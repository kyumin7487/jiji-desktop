import { run } from 'uebersicht';
export const widgetNames={calendar:'달력',clock:'시계',today:'오늘의 배달 목록',weather:'날씨',shortcuts:'바로가기',next:'다음 일정',dday:'D-Day',focus:'집중 타이머',system:'시스템 모니터',music:'음악 플레이어',companion:'지지의 하루'};
export const themeNames={original:'Twilight · 기본',rose:'Rose · 장미빛',forest:'Forest · 숲',ocean:'Ocean · 바다',paper:'Paper · 차분한 색감',auto:'Auto · 시간과 날씨'};
export const filters={original:'none',rose:'hue-rotate(325deg) saturate(0.88)',forest:'hue-rotate(285deg) saturate(0.68)',ocean:'hue-rotate(15deg) saturate(0.85)',paper:'saturate(0.38) sepia(0.22)'};
export const defaultLinks=[{label:'캘린더',type:'app',target:'Calendar'},{label:'메모하기',type:'app',target:'Notes'},{label:'미리 알림',type:'app',target:'Reminders'},{label:'업무 폴더',type:'folder',target:'~/Desktop'}];
const dir='"$HOME/Library/Application Support/Jiji Desktop/Jiji-data"';
const file=dir+'/preferences.json';
const attr='data-jiji-preferences-v030';
export const preferencesEvent='jiji-preferences-v030';
const clamp=(v,min,max,def)=>typeof v==='number'&&Number.isFinite(v)?Math.round(Math.min(max,Math.max(min,v))):def;
const own=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
export const defaultWidget=()=>({visible:true,scale:100,opacity:100,theme:'original'});
export const freshPreferences=()=>({version:1,widgets:Object.fromEntries(Object.keys(widgetNames).map(id=>[id,defaultWidget()])),links:defaultLinks.map(x=>({...x})),snap:true});
export const normalizeLink=(x,fallback)=>{
 if(!x||typeof x!=='object')return {...fallback};
 const type=['app','url','folder'].includes(x.type)?x.type:fallback.type;
 const label=typeof x.label==='string'?x.label.slice(0,20):fallback.label;
 const target=typeof x.target==='string'?x.target.slice(0,2048):fallback.target;
 return {label,type,target};
};
export const normalizePreferences=p=>{
 const d=freshPreferences();if(!p||p.version!==1)return d;
 for(const id of Object.keys(widgetNames)){
  const v=(p.widgets||{})[id];if(!v||typeof v!=='object')continue;
  d.widgets[id]={visible:v.visible!==false,scale:clamp(v.scale,70,150,100),opacity:clamp(v.opacity,25,100,100),theme:own(themeNames,v.theme)?v.theme:'original'};
 }
 if(Array.isArray(p.links))d.links=d.links.map((v,i)=>normalizeLink(p.links[i],v));
 d.snap=p.snap!==false;return d;
};
export const readPreferences=()=>{try{return normalizePreferences(JSON.parse(document.documentElement.getAttribute(attr)||'null'));}catch(e){return freshPreferences();}};
export const previewPreferences=p=>{document.documentElement.setAttribute(attr,JSON.stringify(normalizePreferences(p)));window.dispatchEvent(new CustomEvent(preferencesEvent));};
const quote=s=>"'"+String(s).replace(/'/g,"'\"'\"'")+"'";
export const loadPreferences=()=>run('if [ -e '+file+' ]; then /bin/cat '+file+'; else /bin/echo null; fi').then(s=>normalizePreferences(JSON.parse(s)));
export const savePreferences=p=>run('/bin/mkdir -p '+dir+' && tmp=$(/usr/bin/mktemp '+dir+'/.preferences.XXXXXX) && ( /usr/bin/printf %s '+quote(JSON.stringify(normalizePreferences(p)))+' > "$tmp" && /bin/mv -f "$tmp" '+file+' || { /bin/rm -f "$tmp"; exit 1; } )');
export const validateLink=x=>{
 const label=x.label.trim(),target=x.target.trim();if(!label||!target||/[\x00-\x1f\x7f]/.test(target))return '이름과 대상을 입력해 주세요.';
 if(x.type==='url'){try{const u=new URL(target);if(!['http:','https:'].includes(u.protocol)||!u.hostname)throw Error();}catch(e){return 'http:// 또는 https:// 주소를 입력해 주세요.';}}
 else if(x.type==='folder'&&!target.startsWith('/')&&!target.startsWith('~/'))return '폴더는 / 또는 ~/로 시작하는 경로를 입력해 주세요.';
 else if(x.type==='app'&&target.startsWith('-'))return '앱 이름을 입력해 주세요.';
 return '';
};
export const linkCommand=x=>{
 if(validateLink(x))throw Error('바로가기 설정을 확인해 주세요.');
 const target=x.target.trim();
 if(x.type==='app')return '/usr/bin/open -a '+quote(target);
 if(x.type==='folder'&&target.startsWith('~/'))return '/usr/bin/open -- "$HOME"/'+quote(target.slice(2));
 return '/usr/bin/open -- '+quote(target);
};
