import {run} from 'uebersicht';
import {widgetNames,normalizePreferences,loadPreferences,previewPreferences} from './preferences.js';
import {setEditMode} from './layout.jsx';
const ids=Object.keys(widgetNames);
export const modes={work:'업무',focus:'집중',rest:'휴식',home:'집'};
const visible={work:['calendar','clock','today','weather','shortcuts','next','system'],focus:['clock','today','focus','next'],rest:['clock','weather','music','companion'],home:['calendar','clock','weather','today','dday','music','companion']};
const dir='"$HOME/Library/Application Support/Jiji Desktop/Jiji-data"';
const quote=s=>"'"+String(s).replace(/'/g,"'\"'\"'")+"'";
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const read=async f=>JSON.parse(await run('/bin/cat '+dir+'/'+f+' 2>/dev/null || /bin/echo null'));
const pos=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Math.abs(p.x)<=50000&&Math.abs(p.y)<=50000?{x:p.x,y:p.y,...(p.space==='screen'?{space:'screen'}:{})}:{x:0,y:0};
export function normalizeSnapshot(s){
 if(!s||!s.widgets||typeof s.widgets!=='object'||!s.layout||typeof s.layout!=='object')throw Error('프리셋 형식이 올바르지 않습니다.');
 const widgets=normalizePreferences({version:1,widgets:s.widgets}).widgets;
 return {widgets,layout:Object.fromEntries(ids.map(id=>[id,pos(s.layout[id])])),snap:s.snap!==false};
}
export function normalizeArchive(a){
 if(a===null)return {version:1,slots:{},previous:null,active:null};
 if(!a||a.version!==1||!a.slots||typeof a.slots!=='object')throw Error('프리셋 파일 형식 오류');
 const slots={};for(const k of Object.keys(modes))if(own(a.slots,k))slots[k]=normalizeSnapshot(a.slots[k]);
 return {version:1,slots,previous:a.previous?normalizeSnapshot(a.previous):null,active:own(modes,a.active)?a.active:null};
}
export function defaultMode(id,current){
 if(!own(modes,id))throw Error('알 수 없는 모드');
 const s=normalizeSnapshot(current);
 for(const k of ids)s.widgets[k]={...s.widgets[k],visible:visible[id].includes(k)};
 return s;
}
export const parseDisplayAction=a=>{const m=/^display-(switch|save)-(work|home)-([a-f0-9]{64})$/.exec(a);return m?{kind:m[1],mode:m[2],key:m[3]}:null;};
export const parseAction=a=>{const d=parseDisplayAction(a);if(d)return {kind:'display',...{display:d}};const m=/^preset-(apply|save)-(work|focus|rest|home)$/.exec(a);return m?{kind:m[1],id:m[2]}:a==='preset-undo'?{kind:'undo'}:null;};
const flush=async()=>{setEditMode(false);const waits=[];window.dispatchEvent(new CustomEvent('jiji-layout-flush-v060',{detail:waits}));await Promise.all(waits);};
const capture=async()=>{const p=await loadPreferences();const all=await Promise.all(ids.map(id=>read('layout-'+id+'.json')));return {preferences:p,snapshot:normalizeSnapshot({widgets:p.widgets,snap:p.snap,layout:Object.fromEntries(ids.map((id,i)=>[id,all[i]]))})};};
// Stage all changed JSON files, then replace individually; roll back on ordinary errors.
export function transactionCommand(files){
 const names=Object.keys(files);if(!names.length||names.some(n=>!['presets.json','preferences.json','preset-status.json','display-profiles.json',...ids.map(id=>'layout-'+id+'.json')].includes(n)))throw Error('Invalid file');
 const lines=['set -eu','umask 077','cd '+dir,'stage=$(/usr/bin/mktemp -d .preset-txn.XXXXXX)','committing=0','cleanup(){ rc=$?; trap - EXIT; if [ "$committing" = 1 ] && [ "$rc" != 0 ]; then for f in '+names.join(' ')+'; do if [ -f "$stage/old/$f" ]; then /bin/mv -f "$stage/old/$f" "$f" || true; else /bin/rm -f "$f"; fi; done; fi; /bin/rm -rf "$stage"; exit "$rc"; }','trap cleanup EXIT','trap "exit 1" HUP INT TERM','/bin/mkdir "$stage/old" "$stage/new"'];
 for(const n of names){lines.push('if [ -f '+n+' ]; then /bin/cp -p '+n+' "$stage/old/'+n+'"; fi');lines.push('/usr/bin/printf %s '+quote(JSON.stringify(files[n]))+' > "$stage/new/'+n+'"');}
 lines.push('committing=1');for(const n of names)lines.push('/bin/mv -f "$stage/new/'+n+'" '+n);lines.push('committing=0');
 return '/bin/bash -c '+quote(lines.join('\n'));
}
export const writeFiles=files=>run(transactionCommand(files));
export const report=(message,ok=true)=>writeFiles({'preset-status.json':{message,ok,at:Date.now()}});
export async function executePreset(action){
 const a=parseAction(action);if(!a)throw Error('지원하지 않는 명령');
 if(a.kind==='display')return executeDisplay(a.display);
 await flush();const {preferences,snapshot}=await capture();const archive=normalizeArchive(await read('presets.json'));
 if(a.kind==='save'){
  archive.slots[a.id]=snapshot;archive.active=a.id;
  await writeFiles({'presets.json':archive});return {message:modes[a.id]+' 모드 저장 완료',preferences:null};
 }
 const target=a.kind==='undo'?archive.previous:archive.slots[a.id]||defaultMode(a.id,snapshot);
 if(!target)throw Error('복원할 이전 배치가 없습니다.');
 const next=normalizePreferences({...preferences,widgets:target.widgets,snap:target.snap});
 // Links and all non-appearance data are preserved across profile switches.
 const files={'preferences.json':next};for(const id of ids)files['layout-'+id+'.json']=target.layout[id];
 if(a.kind==='apply'&&!archive.slots[a.id])archive.slots[a.id]=target;
 archive.previous=snapshot;archive.active=a.kind==='undo'?null:a.id;files['presets.json']=archive;
 await writeFiles(files);
 previewPreferences(next);window.dispatchEvent(new CustomEvent('jiji-layout-preset-v060',{detail:target.layout}));
 return {message:a.kind==='undo'?'이전 배치 복원 완료':modes[a.id]+' 모드 적용 완료',preferences:next};
}

const keyOK=k=>typeof k==='string'&&/^[a-f0-9]{64}$/.test(k);
export function normalizeDisplays(raw){
 if(raw===null)return {version:1,active:null,profiles:{}};
 if(!raw||raw.version!==1||!raw.profiles||typeof raw.profiles!=='object'||Array.isArray(raw.profiles))throw Error('모니터 프로필 파일 오류');
 const profiles={};for(const k of Object.keys(raw.profiles))if(keyOK(k))profiles[k]=normalizeSnapshot(raw.profiles[k]);
 return {version:1,active:keyOK(raw.active)&&own(profiles,raw.active)?raw.active:null,profiles};
}
// Only one view may change the display archive at a time. Lock is local and released on completion.
const displayLock='display-switch.lock';
async function executeDisplay(a){
 const acquired=(await run('cd '+dir+' && ( /bin/mkdir '+displayLock+' 2>/dev/null && /bin/echo yes || /bin/echo busy )')).trim()==='yes';
 if(!acquired)throw Error('다른 화면에서 배치를 전환 중입니다. 잠시 후 재시도합니다.');
 try{
  const archive=normalizeDisplays(await read('display-profiles.json'));
  if(a.kind==='switch'&&archive.active===a.key){
   // A second view may receive the same command; refresh its local view without another disk write.
   const target=archive.profiles[a.key],p=await loadPreferences();previewPreferences(p);window.dispatchEvent(new CustomEvent('jiji-layout-preset-v060',{detail:target.layout}));
   return {message:'현재 모니터 배치 유지',preferences:p};
  }
  await flush();const {preferences,snapshot}=await capture();
  if(a.kind==='save'||!archive.active){
   archive.profiles[a.key]=snapshot;archive.active=a.key;await writeFiles({'display-profiles.json':archive});
   return {message:'현재 모니터 배치 저장 완료',preferences:null};
  }
  archive.profiles[archive.active]=snapshot;
  const presets=normalizeArchive(await read('presets.json'));
  const target=archive.profiles[a.key]||presets.slots[a.mode]||defaultMode(a.mode,snapshot);
  const next=normalizePreferences({...preferences,widgets:target.widgets,snap:target.snap});
  archive.profiles[a.key]=target;archive.active=a.key;
  // Keep existing one-step preset undo available; named preset slots are unchanged.
  presets.previous=snapshot;presets.active=null;
  const files={'preferences.json':next,'display-profiles.json':archive,'presets.json':presets};
  for(const id of ids)files['layout-'+id+'.json']=target.layout[id];
  await writeFiles(files);previewPreferences(next);window.dispatchEvent(new CustomEvent('jiji-layout-preset-v060',{detail:target.layout}));
  return {message:(a.mode==='work'?'외부 모니터':'맥북 단독')+' 배치 전환 완료',preferences:next};
 }finally{await run('cd '+dir+' && /bin/rmdir '+displayLock+' 2>/dev/null || true');}
}
