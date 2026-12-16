#!/usr/bin/env python3
"""Local cache and maintenance. No remote diagnostics or arbitrary commands."""
import datetime, fcntl, hashlib, json, math, os, pathlib, subprocess, sys, tempfile, time
from contextlib import contextmanager
ROOT=pathlib.Path.home()/ 'Library/Application Support/Jiji Desktop'
DATA=ROOT/'Jiji-data'; CACHE=DATA/'cache-v090'; BACKUP=ROOT/'Jiji-backups'
IDS='calendar clock today weather shortcuts next dday focus system music companion'.split()
NAMES={'preferences.json','presets.json','display-profiles.json','weather-location.json','tasks.json','focus.json','dday.json','economy.txt'}|{'layout-'+x+'.json' for x in IDS}
MAX=16*1024*1024
os.umask(0o077)
def atomic(path, content):
    path.parent.mkdir(parents=True,exist_ok=True)
    fd,tmp=tempfile.mkstemp(prefix='.jiji-',dir=str(path.parent))
    try:
        with os.fdopen(fd,'wb') as out: out.write(content);out.flush();os.fsync(out.fileno())
        os.replace(tmp,path)
    finally:
        if os.path.exists(tmp): os.unlink(tmp)
@contextmanager
def locked(path):
    path.parent.mkdir(parents=True,exist_ok=True)
    with path.open('a') as f:
        fcntl.flock(f,fcntl.LOCK_EX)
        yield

def dumps(x): return json.dumps(x,ensure_ascii=False,allow_nan=False,separators=(',',':')).encode('utf-8')
def read_json(path):
    if path.stat().st_size>MAX: raise ValueError('파일 크기 제한 초과')
    return json.loads(path.read_text(encoding='utf-8'),parse_constant=lambda x: (_ for _ in ()).throw(ValueError('invalid JSON')))
def cached(key,ttl,producer):
    file=CACHE/(key+'.json'); fail=CACHE/(key+'.fail')
    with locked(CACHE/(key+'.lock')):
        now=time.time()
        try:
            obj=read_json(file)
            if 0<=now-obj['at']<ttl:return obj['value']
        except (OSError,ValueError,KeyError,TypeError):pass
        try:
            if 0<=now-fail.stat().st_mtime<30:raise RuntimeError('잠시 후 재시도')
        except FileNotFoundError:pass
        try: value=producer()
        except Exception:
            atomic(fail,b'failed');raise
        atomic(file,dumps({'at':time.time(),'value':value}));return value

def weather(lat,lon,ttl):
    lat=float(lat);lon=float(lon)
    if not (-90<=lat<=90 and -180<=lon<=180) or ttl not in (900,1800):raise ValueError('invalid coordinates/interval')
    coords=f'{lat:.6f},{lon:.6f}';key='weather-'+hashlib.sha256(coords.encode()).hexdigest()[:24]
    def fetch():
        url=f'https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&current=temperature_2m,weather_code,is_day,apparent_temperature&hourly=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=2'
        data=json.loads(subprocess.check_output(['/usr/bin/curl','-fsSL','--max-time','15',url],timeout=20))
        if not isinstance(data.get('current'),dict) or not isinstance(data.get('hourly',{}).get('time'),list) or not isinstance(data.get('daily'),dict):raise ValueError('invalid forecast')
        return data
    return cached(key,ttl,fetch)
def system(ttl):
    if ttl not in (6,20):raise ValueError('invalid interval')
    def sample():
        raw=subprocess.check_output(['/bin/bash',str(pathlib.Path(__file__).with_name('system-sample.sh'))],timeout=20,text=True)
        if not any(line.startswith('at\t') for line in raw.splitlines()):raise ValueError('invalid sample')
        return raw
    return cached('system',ttl,sample)
def validate(name,value):
    if name not in NAMES:raise ValueError('허용되지 않은 파일: '+name)
    if name=='economy.txt':
        if value not in ('0','1'):raise ValueError('절전 설정 형식 오류')
    elif name.startswith('layout-'):
        if not isinstance(value,dict) or any(type(value.get(k)) not in (int,float) or not math.isfinite(value[k]) or abs(value[k])>50000 for k in ('x','y')) or value.get('space') not in (None,'screen'):raise ValueError('배치 좌표 오류')
    elif name in ('preferences.json','presets.json','display-profiles.json'):
        field={'preferences.json':'widgets','presets.json':'slots','display-profiles.json':'profiles'}[name]
        if not isinstance(value,dict) or value.get('version')!=1 or not isinstance(value.get(field),dict):raise ValueError('설정 형식 오류: '+name)
    elif name=='dday.json' and value is None:pass
    elif not isinstance(value,(dict,list)):raise ValueError('데이터 형식 오류: '+name)
    return value

def capture():
    values={}
    for name in sorted(NAMES):
        p=DATA/name
        if p.is_file():values[name]=validate(name,p.read_text().strip() if name=='economy.txt' else read_json(p))
    return {'format':'jiji-backup','version':1,'created':datetime.datetime.now(datetime.timezone.utc).isoformat(),'files':values}
def export():
    BACKUP.mkdir(parents=True,exist_ok=True)
    folder=pathlib.Path(tempfile.mkdtemp(prefix='settings-v090-'+time.strftime('%Y%m%d-%H%M%S')+'-',dir=BACKUP))
    path=folder/'Jiji-settings.json';atomic(path,dumps(capture()));return path

def restore(path):
    raw=read_json(path)
    if not isinstance(raw,dict) or raw.get('format')!='jiji-backup' or raw.get('version')!=1 or not isinstance(raw.get('files'),dict) or not raw['files']:raise ValueError('지원하지 않는 백업')
    values={k:validate(k,v) for k,v in raw['files'].items()}
    with locked(DATA/'maintenance.lock'):
        previous=export();old={k:(DATA/k).read_bytes() if (DATA/k).is_file() else None for k in values};changed=[]
        try:
            for k,v in values.items():
                atomic(DATA/k,v.encode() if k=='economy.txt' else dumps(v));changed.append(k)
        except Exception:
            for k in changed:
                if old[k] is None:(DATA/k).unlink(missing_ok=True)
                else:atomic(DATA/k,old[k])
            raise
    return previous

def diagnose():
    missing=[];invalid=[];present=0
    for name in sorted(NAMES):
        path=DATA/name
        if not path.is_file():continue
        try:validate(name,path.read_text().strip() if name=='economy.txt' else read_json(path));present+=1
        except Exception:invalid.append(name)
    for name in ['01-clock.jsx','02-today.jsx','03-weather.jsx','04-shortcuts.jsx','08-settings.jsx','09-system.jsx','10-music.jsx','lib/layout.jsx','lib/preferences.js','lib/presets.js']:
        if not (pathlib.Path(__file__).parent.parent/name).is_file():missing.append(name)
    report={'version':'0.9.0','at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'valid_files':present,'invalid_files':invalid,'missing_sources':missing,'economy':(DATA/'economy.txt').is_file() and (DATA/'economy.txt').read_text().strip()=='1'}
    atomic(DATA/'diagnostics-v090.json',dumps(report));return f"진단 완료 · 정상 데이터 {present}개 / 형식 오류 {len(invalid)}개 / 누락 소스 {len(missing)}개"
def main(args):
    if args[0]=='weather' and len(args)==4: print(json.dumps(weather(args[1],args[2],int(args[3])),ensure_ascii=False))
    elif args[0]=='system' and len(args)==2: print(system(int(args[1])),end='')
    elif args==['export']: print('백업 완료: '+export().parent.name)
    elif args==['diagnose']:print(diagnose())
    elif len(args)==2 and args[0]=='economy' and args[1] in ('0','1'):atomic(DATA/'economy.txt',args[1].encode());print('절전 모드 '+('켜짐' if args[1]=='1' else '꺼짐'))
    elif len(args)==2 and args[0]=='restore': print('복원 완료 · 직전 백업: '+str(restore(pathlib.Path(args[1]))))
    else:raise ValueError('지원하지 않는 명령')
if __name__=='__main__':
    try:main(sys.argv[1:])
    except Exception as e: print(str(e),file=sys.stderr);sys.exit(1)
