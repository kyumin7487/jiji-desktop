import { helper,quoteArg,economy } from './lib/performance.js';
import { readPreferences } from './lib/preferences.js';
import { publishSignal } from './lib/companion-data.js';
import { Movable, makeLayout, layoutCSS, setEditMode } from './lib/layout.jsx';
import { run } from 'uebersicht';
// Coordinates are city centers; custom locations use Open-Meteo geocoding.
const presets=[
 {name:'진주시',latitude:35.18,longitude:128.11,admin:'경상남도'},
 {name:'창원시',latitude:35.228,longitude:128.681,admin:'경상남도'},
 {name:'사천시',latitude:35.003,longitude:128.064,admin:'경상남도'},
 {name:'서울특별시',latitude:37.5665,longitude:126.978,admin:'대한민국'},
 {name:'부산광역시',latitude:35.1796,longitude:129.0756,admin:'대한민국'},
 {name:'제주시',latitude:33.4996,longitude:126.5312,admin:'제주특별자치도'}
];
const fallback=presets[0];
const dir='"$HOME/Library/Application Support/Jiji Desktop/Jiji-data"';
const file=dir+'/weather-location.json';
const quote=s=>"'"+String(s).replace(/'/g,"'\"'\"'")+"'";
const parse=s=>{try{return JSON.parse(s)}catch(e){return null;}};
const valid=p=>p&&typeof p.name==='string'&&p.name.trim()&&p.name.length<=150&&typeof p.latitude==='number'&&Number.isFinite(p.latitude)&&Math.abs(p.latitude)<=90&&typeof p.longitude==='number'&&Number.isFinite(p.longitude)&&Math.abs(p.longitude)<=180;
const same=(a,b)=>a&&b&&a.latitude===b.latitude&&a.longitude===b.longitude;
const forecast=p=>'https://api.open-meteo.com/v1/forecast?latitude='+p.latitude+'&longitude='+p.longitude+'&current=temperature_2m,weather_code,is_day,apparent_temperature&hourly=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=2';
const curl=url=>run('/usr/bin/curl -fsSL --max-time 15 '+quote(url));
let selected=null, generation=0, changing=false, searchGeneration=0, lastAt=0, busy=false;
export const initialState={location:fallback,data:null,picker:false,results:null,searching:false,saving:false,loading:true,notice:'',error:''};
export const refreshFrequency=60000;
const refresh=async(dispatch,p)=>{
 const id=++generation;
 try{
  const data=parse(await run(helper+' weather '+quoteArg(p.latitude)+' '+quoteArg(p.longitude)+' '+(economy()?1800:900)));
  if(!data||!data.current||!data.hourly||!data.daily||!Array.isArray(data.hourly.time))throw Error('invalid forecast');
  if(id===generation){lastAt=Date.now();publishSignal('weather',{code:data.current.weather_code,at:Date.now()});dispatch({type:'forecast',location:p,data});}
 }catch(e){if(id===generation)dispatch({type:'forecastError',location:p});}
};
export const command=async dispatch=>{
 if(changing||busy||!readPreferences().widgets.weather.visible)return;
 if(selected&&Date.now()-lastAt<(economy()?1800000:900000))return;
 busy=true;try{
 if(!selected){
  const id=generation;
  let p=null;
  try{p=parse(await run('/bin/cat '+file+' 2>/dev/null || /bin/echo null'));}catch(e){}
  if(id!==generation||changing)return;
  selected=valid(p)?p:fallback;
  dispatch({type:'location',location:selected});
 }
 if(!changing)await refresh(dispatch,selected);
 }finally{busy=false;}
};
export const updateState=(e,s)=>{
 switch(e.type){
  case 'toggle':return {...s,picker:!s.picker,results:null,notice:'',searching:false};
  case 'back':return {...s,results:null,notice:'',searching:false};
  case 'searching':return {...s,searching:true,results:null,notice:''};
  case 'results':return {...s,searching:false,results:e.results,notice:e.results.length?'':'검색 결과가 없어요. 다른 이름으로 검색해 주세요.'};
  case 'notice':return {...s,searching:false,saving:false,notice:e.notice};
  case 'saving':return {...s,saving:true,notice:''};
  case 'location':return {...s,location:e.location,data:same(s.location,e.location)?s.data:null,loading:true,error:''};
  case 'selected':return {...s,location:e.location,data:null,picker:false,results:null,saving:false,searching:false,loading:true,notice:'',error:''};
  case 'forecast':return {...s,location:e.location,data:e.data,loading:false,error:''};
  case 'forecastError':return {...s,location:e.location,loading:false,error:'날씨 연결 실패'};
  default:return s;
 }
};
const choose=async(p,dispatch)=>{
 if(changing||!valid(p))return;
 changing=true; ++generation; ++searchGeneration;
 dispatch({type:'saving'});
 try{
  const clean={name:p.name,latitude:p.latitude,longitude:p.longitude,admin:p.admin||''};
  await run('/bin/mkdir -p '+dir+' && /usr/bin/printf %s '+quote(JSON.stringify(clean))+' > '+file+'.tmp && /bin/mv '+file+'.tmp '+file);
  selected=clean; changing=false; publishSignal('weather',null);
  dispatch({type:'selected',location:clean});
  await refresh(dispatch,clean);
 }catch(e){changing=false;dispatch({type:'notice',notice:'지역 저장 실패. 다시 시도해 주세요.'});if(selected)await refresh(dispatch,selected);}
};
const searchDialog=async dispatch=>{
 const id=++searchGeneration;
 dispatch({type:'searching'});
 let q;
 try{
  // Native dialog avoids keyboard-focus issues in desktop widgets.
  const script='text returned of (display dialog "날씨를 확인할 도시 이름을 입력하세요. (예: 대전, Tokyo)" default answer "" buttons {"취소", "검색"} default button "검색" cancel button "취소" with title "Jiji · 날씨 지역")';
  q=(await run('/usr/bin/osascript -e '+quote(script))).trim().slice(0,100);
 }catch(e){if(id===searchGeneration)dispatch({type:'notice',notice:''});return;}
 if(id!==searchGeneration)return;
 if(q.length<2){dispatch({type:'notice',notice:'도시 이름을 두 글자 이상 입력해 주세요.'});return;}
 try{
  const url='https://geocoding-api.open-meteo.com/v1/search?name='+encodeURIComponent(q)+'&count=10&language=ko&format=json';
  const obj=parse(await curl(url));
  if(!obj||obj.error)throw Error('invalid search');
  const results=(Array.isArray(obj.results)?obj.results:[]).filter(valid).map(p=>({name:p.name,latitude:p.latitude,longitude:p.longitude,admin:[p.admin1,p.country].filter(Boolean).join(' · ')}));
  if(id===searchGeneration)dispatch({type:'results',results});
 }catch(e){if(id===searchGeneration)dispatch({type:'notice',notice:'검색 연결 실패. 다시 시도해 주세요.'});}
};
export const className=`top:372px; font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif; color:#f8f1f7; width:320px; right:110px; text-shadow:0 1px 2px #182b5530; .glass{box-sizing:border-box;position:relative;overflow:hidden;border-radius:21px;border:1px solid rgba(235,244,255,.26);box-shadow:0 8px 24px #11234344,inset 0 1px 1px #ffffff26,inset 0 -1px 1px #ffffff12;} button{font:inherit;cursor:pointer;color:inherit;border:0;} button:focus-visible,input:focus-visible{outline:2px solid #fbc5d1;outline-offset:2px;}
.glass{height:176px;padding:13px 15px;background:linear-gradient(155deg,#41699edb 0%,#6779a5e6 52%,#bd8ca9e8 100%);}.town{position:absolute;right:0;bottom:0;width:135px;height:61px;background:url(data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAzMjAgOTAiPjxkZWZzPjxsaW5lYXJHcmFkaWVudCBpZD0iaCIgeDI9IjAiIHkyPSIxIj48c3RvcCBzdG9wLWNvbG9yPSIjMjUzZTcwIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMTgyZDUyIi8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+PHBhdGggZD0iTTAgOTBWNzhMMTMgNzAgMjMgNzUgMzYgNTggNDkgNzAgNjEgNjIgNzEgNzMgODYgNjUgMTAxIDczIDExMiA2MiAxMzAgNzIgMTQ1IDU3IDE1OCA3MCAxNzMgNjQgMTg1IDcxIDE5OSA1MSAyMTUgNjQgMjI2IDUwIDI0MCA2MSAyNTEgNDggMjY4IDU2IDI4MCAzOCAyOTQgNTQgMzA5IDQwIDMyMCA0NlY5MFoiIGZpbGw9IiMzOTRkODAiIG9wYWNpdHk9Ii42NSIvPjxwYXRoIGQ9Ik0wIDkwVjg2SDE0Vjc2TDI1IDY4IDM2IDc2VjkwSDQ4VjgwTDU4IDcxIDcyIDgwVjkwSDg4Vjc5TDEwMSA2NyAxMTQgNzlWOTBIMTI4Vjc4TDE0MyA2OCAxNTggNzhWOTBIMTc0VjcyTDE4OSA2MCAyMDUgNzJWOTBIMjE2VjY0TDIzMCA1MiAyNDQgNjRWOTBIMjUyVjQxSDI1OFYzMUwyNjYgMTAgMjc0IDMxVjQxSDI4MFY5MEgyODdWNjVMMzAzIDQ5IDMyMCA2NVY5MFoiIGZpbGw9IiMxYzMxNTgiLz48ZyBmaWxsPSIjZjdiZjg3IiBvcGFjaXR5PSIuOSI+PHJlY3QgeD0iMjQiIHk9Ijc5IiB3aWR0aD0iMyIgaGVpZ2h0PSI1Ii8+PHJlY3QgeD0iMTAxIiB5PSI4MSIgd2lkdGg9IjQiIGhlaWdodD0iNSIvPjxyZWN0IHg9IjE0MSIgeT0iODAiIHdpZHRoPSI0IiBoZWlnaHQ9IjUiLz48cmVjdCB4PSIxODYiIHk9Ijc0IiB3aWR0aD0iNSIgaGVpZ2h0PSI3Ii8+PHJlY3QgeD0iMjI4IiB5PSI2OSIgd2lkdGg9IjUiIGhlaWdodD0iOCIvPjxyZWN0IHg9IjI2MyIgeT0iNDgiIHdpZHRoPSI2IiBoZWlnaHQ9IjkiLz48Y2lyY2xlIGN4PSIyNjYiIGN5PSIzNyIgcj0iMyIvPjxyZWN0IHg9IjMwMCIgeT0iNzAiIHdpZHRoPSI1IiBoZWlnaHQ9IjgiLz48L2c+PC9zdmc+) right bottom/auto 100% no-repeat;pointer-events:none;}.main{display:flex;justify-content:space-between;position:relative;z-index:1;}.loc{font-size:13px;font-weight:600;}.temp{font-size:39px;font-weight:300;line-height:46px;letter-spacing:-2px;}.right{text-align:right;display:flex;flex-direction:column;align-items:flex-end;gap:4px;font-size:11px;}.range{font-size:10px;opacity:.85;}.hours{position:relative;z-index:1;display:grid;grid-template-columns:repeat(6,1fr);margin-top:8px;padding-top:9px;border-top:1px solid #ffffff35;text-align:center;}.hour{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:10px;font-weight:500;}.hour span:first-child{opacity:.8;}.source{position:absolute;bottom:3px;left:15px;font-size:7px;opacity:.7;}.err{font-size:12px;margin-top:20px;line-height:1.7;}
.loc{background:transparent;padding:0;display:flex;align-items:center;gap:5px;max-width:182px;text-align:left;}.locname{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}.loc:hover{color:#fff;}.chev{font-size:10px;opacity:.8;}.picker{position:relative;z-index:2;}.pickerhead{display:flex;align-items:center;justify-content:space-between;font-size:13px;font-weight:650;margin-bottom:8px;}.close{background:#ffffff25;border-radius:50%;width:22px;height:22px;font-size:15px;line-height:20px;}.cities{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;}.city{min-width:0;background:#ffffff20;border:1px solid #ffffff20;border-radius:8px;padding:5px 3px;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}.city.active{background:#b9d4f65c;border-color:#c7ddff88;}.city:hover,.searchbtn:hover,.result:hover{background:#ffffff40;}.searchbtn{width:100%;margin-top:6px;background:#ffffff26;border:1px solid #ffffff25;border-radius:8px;padding:5px;font-size:11px;}.hint{font-size:9px;opacity:.9;margin-top:5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}.results{max-height:98px;overflow:auto;}.result{display:flex;align-items:center;justify-content:space-between;gap:6px;width:100%;text-align:left;padding:5px 7px;background:#ffffff1a;border-bottom:1px solid #ffffff20;font-size:11px;}.result small{font-size:9px;opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}.result strong{white-space:nowrap;}.back{background:transparent;font-size:10px;padding:0;margin-top:5px;}button:disabled{opacity:.6;cursor:default;}
${layoutCSS}
`;
const condition=c=>c===0?'맑음':c===1?'대체로 맑음':c===2?'부분 흐림':c===3?'흐림':c<=48?'안개':c<=67?'비':c<=77?'눈':c<=82?'소나기':c<=86?'눈':'뇌우';
const Icon=({code,size=20,day=true})=>{const sun=code===0;const rain=(code>=51&&code<=67)||(code>=80&&code<=82)||code>=95;const snow=(code>=71&&code<=77)||(code>=85&&code<=86);return <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">{sun?(day?<g fill="#ffe2a3" stroke="#ffe2a3" strokeWidth="1.6" strokeLinecap="round"><circle cx="16" cy="16" r="7"/>{Array.from({length:8},(_,i)=><line key={i} x1="16" y1="2" x2="16" y2="5" transform={'rotate('+i*45+' 16 16)'}/>)}</g>:<path d="M23 25A12 12 0 1 1 15 4a10 10 0 0 0 8 21" fill="#ffe2a3"/>):<g><path d="M8 22a6 6 0 0 1 0-12 9 9 0 0 1 17 2 5 5 0 0 1 0 10Z" fill="#f4edf4" opacity=".92"/>{rain?<g stroke="#c7e3ff" strokeWidth="2" strokeLinecap="round"><path d="m9 25-2 4m10-4-2 4m10-4-2 4"/></g>:snow?<g fill="#fff"><circle cx="9" cy="27" r="1.7"/><circle cx="17" cy="29" r="1.7"/><circle cx="25" cy="26" r="1.7"/></g>:null}</g>}</svg>;};

const Picker=({s,dispatch})=><div className="picker"><div className="pickerhead"><span>날씨 지역 변경</span><button className="close" disabled={s.saving} title="닫기" onClick={()=>{++searchGeneration;dispatch({type:'toggle'});}}>×</button></div>{s.results&&s.results.length?<div><div className="results">{s.results.map((p,i)=><button className="result" disabled={s.saving} key={i} onClick={()=>choose(p,dispatch)}><strong>{p.name}</strong><small>{p.admin}</small></button>)}</div><button className="back" disabled={s.saving} onClick={()=>dispatch({type:'back'})}>‹ 지역 목록</button></div>:<div><div className="cities">{presets.map((p,i)=><button key={i} className={'city'+(same(p,s.location)?' active':'')} disabled={s.saving||s.searching} onClick={()=>choose(p,dispatch)}>{['진주','창원','사천','서울','부산','제주'][i]}</button>)}</div><button className="searchbtn" disabled={s.searching||s.saving} onClick={()=>searchDialog(dispatch)}>{s.searching?'검색 중…':'⌕ 다른 도시 검색'}</button></div>}<div className="hint">{s.saving?'지역 저장 중…':s.notice||'선택한 지역은 자동 저장돼요.'}</div></div>;
const layout=makeLayout('weather','날씨');
const renderCard=(s,dispatch)=>{
 const data=s.data;
 const locationButton=<button className="loc" title="날씨 지역 변경" aria-label="날씨 지역 변경" onClick={()=>dispatch({type:'toggle'})}><span className="locname">{s.location.name}</span><span className="chev">⌄</span></button>;
 if(s.picker)return <div className="glass"><div className="town"/><Picker s={s} dispatch={dispatch}/></div>;
 if(!data||!data.current)return <div className="glass"><div className="town"/>{locationButton}<div className="err">{s.error||'날씨 불러오는 중…'}<br/>{s.error?'인터넷 연결을 확인해 주세요.':'선택한 지역의 날씨를 가져오고 있어요.'}</div>{s.error?<button className="back" onClick={()=>refresh(dispatch,selected||s.location)}>다시 불러오기 ↻</button>:null}</div>;
 const c=data.current,h=data.hourly,d=data.daily;
 const start=h.time.findIndex(t=>t.slice(0,13)===c.time.slice(0,13));
 const indices=Array.from({length:6},(_,i)=>Math.max(0,start)+i).filter(i=>i<h.time.length);
 const fmt=x=>Number.isFinite(x)?Math.round(x)+'°':'—';
 return <div className="glass"><div className="town"/><div className="main"><div>{locationButton}<div className="temp">{fmt(c.temperature_2m)}</div></div><div className="right"><Icon code={c.weather_code} day={c.is_day===1} size={27}/><span>{condition(c.weather_code)}</span><span className="range">최고 {fmt(d.temperature_2m_max[0])} / 최저 {fmt(d.temperature_2m_min[0])}</span></div></div><div className="hours">{indices.map((i,j)=><div key={i} className="hour"><span>{j===0&&start>=0?'지금':Number(h.time[i].slice(11,13))+'시'}</span><Icon code={j===0&&start>=0?c.weather_code:h.weather_code[i]} day={j===0&&start>=0?c.is_day===1:h.is_day?h.is_day[i]===1:Number(h.time[i].slice(11,13))>=6&&Number(h.time[i].slice(11,13))<18}/><span>{fmt(j===0&&start>=0?c.temperature_2m:h.temperature_2m[i])}</span></div>)}</div><div className="source">{s.error?'갱신 실패 · 이전 데이터':(economy()?'Open-Meteo · 30분 갱신':'Open-Meteo · 15분 갱신')}</div></div>;
};

export const render=(state,dispatch)=><Movable layout={layout}>{renderCard(state,dispatch)}</Movable>;
