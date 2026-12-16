#!/usr/bin/env python3
"""Read-only GitHub release notification. Does not download or execute installers."""
import json,re,sys,urllib.request
repo_re=re.compile(r'[A-Za-z0-9][A-Za-z0-9-]{0,38}/[A-Za-z0-9_.-]{1,100}\Z')
ver_re=re.compile(r'(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)\Z')
def version(x):
    if not ver_re.fullmatch(x): raise ValueError('버전 형식 오류')
    return tuple(map(int,x.split('.')))
def check(repo,current):
    if not repo_re.fullmatch(repo) or repo.split('/')[1] in ('.','..'):raise ValueError('저장소 형식 오류')
    request=urllib.request.Request('https://api.github.com/repos/'+repo+'/releases/latest',headers={'User-Agent':'JijiDesktop/1.0','Accept':'application/vnd.github+json'})
    with urllib.request.urlopen(request,timeout=20) as response:
        raw=response.read(2097153)
    if len(raw)>2097152:raise ValueError('응답 크기 제한 초과')
    obj=json.loads(raw);tag=obj.get('tag_name','')
    if not tag.startswith('v') or obj.get('draft') or obj.get('prerelease'):raise ValueError('정식 릴리스만 지원')
    target=tag[1:];available=version(target)>version(current)
    return {'status':'available' if available else 'current','version':target if available else current,'message':f'v{target} 릴리스 확인' if available else '최신 버전입니다.'}
if __name__=='__main__':
    try:
        if len(sys.argv)!=4 or sys.argv[1]!='check':raise ValueError('읽기 전용 도구입니다.')
        out=check(*sys.argv[2:])
    except Exception as e:out={'status':'error','message':str(e)[:160]}
    print(json.dumps(out,ensure_ascii=False))
