#!/usr/bin/env python3
import datetime, fcntl, hashlib, json, os, pathlib, plistlib, re, shutil, stat, subprocess, sys, tempfile, zipfile

HOME = pathlib.Path.home()
ROOT = HOME / 'Library/Application Support/Übersicht'
APP = HOME / 'Applications/Jiji Menu.app'
MAX_ZIP = 100 * 1024 * 1024
MAX_EXPANDED = 300 * 1024 * 1024
REPO = re.compile(r'[A-Za-z0-9][A-Za-z0-9-]{0,38}/[A-Za-z0-9_.-]{1,100}\Z')
VERSION = re.compile(r'(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)\Z')

def version(v):
    if not isinstance(v, str) or not VERSION.fullmatch(v): raise ValueError('지원하지 않는 버전 형식')
    return tuple(map(int, v.split('.')))

def repo_name(repo):
    if not isinstance(repo, str) or not REPO.fullmatch(repo) or repo.split('/')[1] in ('.', '..'):
        raise ValueError('저장소 형식: owner/repository')
    return repo

def installed():
    with (APP/'Contents/Info.plist').open('rb') as f:
        return plistlib.load(f)['CFBundleShortVersionString']

def fetch(url, dest, limit, api=False):
    args = ['/usr/bin/curl','--fail','--silent','--show-error','--location','--max-redirs','5','--proto','=https','--proto-redir','=https','--connect-timeout','10','--max-time','120','--max-filesize',str(limit),'--user-agent','JijiDesktop-Updater/0.7.0']
    if api: args += ['--header','Accept: application/vnd.github+json','--header','X-GitHub-Api-Version: 2022-11-28']
    subprocess.run(args+['--output',str(dest),'--',url],check=True,stdin=subprocess.DEVNULL)
    if dest.stat().st_size > limit: raise ValueError('파일 크기 제한 초과')

def asset(release, repo, name, max_size):
    choices = [a for a in release.get('assets',[]) if a.get('name') == name and a.get('state') == 'uploaded']
    if len(choices) != 1: raise ValueError(f'릴리스에 {name} 파일이 필요합니다.')
    a = choices[0]
    expected = f'https://github.com/{repo}/releases/download/{release["tag_name"]}/{name}'
    if a.get('browser_download_url') != expected: raise ValueError('릴리스 다운로드 주소 불일치 (저장소 대소문자 확인)')
    digest = a.get('digest') or ''
    if not re.fullmatch(r'sha256:[a-fA-F0-9]{64}',digest): raise ValueError('GitHub SHA-256 정보 없음')
    size = a.get('size')
    if not isinstance(size,int) or not 0 < size <= max_size: raise ValueError('파일 크기 제한 초과')
    return {'url':expected,'digest':digest.lower(),'size':size}

def download_verified(a, path, limit):
    fetch(a['url'],path,limit)
    if path.stat().st_size != a['size']: raise ValueError('다운로드 크기 불일치')
    h=hashlib.sha256()
    with path.open('rb') as f:
        for block in iter(lambda:f.read(1024*1024),b''): h.update(block)
    if 'sha256:'+h.hexdigest() != a['digest']: raise ValueError('SHA-256 불일치: 설치 차단')

def check(repo, current):
    repo=repo_name(repo); version(current)
    with tempfile.TemporaryDirectory() as tmp:
        p=pathlib.Path(tmp)/'release.json'
        fetch(f'https://api.github.com/repos/{repo}/releases/latest',p,2*1024*1024,True)
        rel=json.loads(p.read_text())
        tag=rel.get('tag_name','')
        if not tag.startswith('v') or rel.get('draft') or rel.get('prerelease'): raise ValueError('정식 vX.Y.Z 릴리스만 지원합니다.')
        target=tag[1:]
        if version(target)<=version(current): return {'status':'current','version':current,'message':'최신 버전입니다.'}
        z=asset(rel,repo,f'jiji-desktop-{tag}.zip',MAX_ZIP)
        m=asset(rel,repo,'jiji-update.json',16384)
        download_verified(m,p,16384)
        manifest=json.loads(p.read_text())
        if manifest.get('version')!=target: raise ValueError('릴리스 매니페스트 버전 불일치')
        sources=manifest.get('from')
        if not isinstance(sources,list) or not sources or any(not isinstance(x,str) or not VERSION.fullmatch(x) for x in sources): raise ValueError('업데이트 호환 버전 정보 오류')
        if current not in sources: return {'status':'blocked','version':target,'message':f'v{target}은 v{current}에서 바로 설치할 수 없습니다. 중간 버전을 먼저 설치하세요.'}
        return {'status':'available','version':target,'repo':repo,'current':current,'zip':z,'message':f'v{target} 업데이트 가능'}

def extract_checked(path,dest,target,current):
    root=f'jiji-desktop-v{target}'
    seen=set(); total=0
    with zipfile.ZipFile(path) as z:
        entries=z.infolist()
        if len(entries)>5000: raise ValueError('ZIP 파일 수 제한 초과')
        for e in entries:
            name=e.filename; parts=name.rstrip('/').split('/')
            if not parts or parts[0]!=root or any(x in ('','.','..') for x in parts) or '\\' in name or '\x00' in name: raise ValueError('안전하지 않은 ZIP 경로')
            key='/'.join(parts).casefold()
            if key in seen: raise ValueError('ZIP 경로 중복')
            seen.add(key)
            mode=(e.external_attr>>16)&0xffff
            if stat.S_IFMT(mode) not in (0,stat.S_IFREG,stat.S_IFDIR) or e.flag_bits&1: raise ValueError('ZIP 특수 파일 또는 암호화 파일 차단')
            total+=e.file_size
            if total>MAX_EXPANDED: raise ValueError('압축 해제 크기 제한 초과')
        # Extract without honoring archived permissions or links.
        for e in entries:
            p=dest.joinpath(*e.filename.rstrip('/').split('/'))
            if e.is_dir(): p.mkdir(parents=True,exist_ok=True); continue
            p.parent.mkdir(parents=True,exist_ok=True)
            with z.open(e) as src,p.open('xb') as out: shutil.copyfileobj(src,out)
    pkg=dest/root
    manifest=json.loads((pkg/'jiji-update.json').read_text())
    if manifest.get('version')!=target or current not in manifest.get('from',[]): raise ValueError('ZIP 내부 호환 버전 불일치')
    if not (pkg/'install.sh').is_file(): raise ValueError('install.sh 누락')
    return pkg

def snapshot():
    label=datetime.datetime.now().strftime('%Y%m%d-%H%M%S')
    folder=ROOT/'Jiji-backups'; folder.mkdir(parents=True,exist_ok=True)
    dst=pathlib.Path(tempfile.mkdtemp(prefix='auto-update-'+label+'-',dir=folder))
    for src,name in [(ROOT/'widgets/Jiji.widget','Jiji.widget'),(ROOT/'Jiji-data','Jiji-data'),(APP,'Jiji Menu.app')]:
        if src.exists(): shutil.copytree(src,dst/name,symlinks=True)
    print('설치 전 백업:',dst,flush=True)
    return dst

def install(job):
    repo=repo_name(job['repo']); current=installed()
    if current!=job['current']: raise ValueError('설치 버전 변경됨. 다시 확인해 주세요.')
    folder=ROOT/'Jiji-updates'; folder.mkdir(parents=True,exist_ok=True)
    with (folder/'update.lock').open('a') as lock:
        try: fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        except BlockingIOError: raise ValueError('다른 업데이트가 진행 중입니다.')
        latest=check(repo,current)
        if latest.get('status')!='available' or any(latest.get(k)!=job.get(k) for k in ('version','zip','repo','current')): raise ValueError('릴리스가 변경되었습니다. 다시 확인해 주세요.')
        with tempfile.TemporaryDirectory(prefix='jiji-release-',dir=folder) as tmp:
            tmp=pathlib.Path(tmp); z=tmp/'package.zip'
            download_verified(latest['zip'],z,MAX_ZIP)
            pkg=extract_checked(z,tmp/'extracted',latest['version'],current)
            backup=snapshot()
            result=subprocess.run(['/bin/bash',str(pkg/'install.sh')],cwd=pkg)
            if result.returncode or installed()!=latest['version']:
                raise RuntimeError(f'설치 실패 또는 버전 불일치. 기존 설치 스크립트의 복구 결과를 확인하세요. 백업: {backup}')
            print(f'v{latest["version"]} 설치 완료!',flush=True)

def main():
    os.umask(0o077)
    if len(sys.argv)==4 and sys.argv[1]=='check':
        try: out=check(sys.argv[2],sys.argv[3])
        except Exception as e: out={'status':'error','message':str(e)[:500]}
        print(json.dumps(out,ensure_ascii=False)); return 0
    if len(sys.argv)==3 and sys.argv[1]=='install':
        try: install(json.loads(pathlib.Path(sys.argv[2]).read_text())); return 0
        except Exception as e: print('업데이트 중단:',e,file=sys.stderr); return 1
    return 2

if __name__=='__main__': sys.exit(main())
