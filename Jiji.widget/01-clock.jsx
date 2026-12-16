import { Movable, makeLayout, layoutCSS, setEditMode } from './lib/layout.jsx';
import { run } from 'uebersicht';
const dataRoot='"$HOME/Library/Application Support/Jiji Desktop/Jiji-data"';
const helper='"$HOME/Library/Application Support/Jiji Desktop/Jiji Calendar.app"';
let lastRead=0,lastLaunch=0;
export const initialState={now:Date.now(),calendar:{status:'loading',days:{}}};
export const command=dispatch=>{
 const now=Date.now();dispatch({type:'tick',now});
 if(now-lastLaunch>=300000){lastLaunch=now;run('/usr/bin/open -g '+helper).catch(()=>{});}
 if(now-lastRead>=10000){lastRead=now;run('/bin/cat '+dataRoot+'/calendar-days.json').then(output=>{
  try{const data=JSON.parse(output);if(data&&typeof data.days==='object'&&data.days!==null)dispatch({type:'calendar',data});}catch(e){}
 }).catch(()=>{});}
};
export const updateState=(e,s)=>e.type==='tick'?{...s,now:e.now}:e.type==='calendar'?{...s,calendar:e.data}:s;
const dateKey=(y,m,d)=>[String(y),String(m+1).padStart(2,'0'),String(d).padStart(2,'0')].join('-');
// Open Calendar at a local date without passing locale-dependent date strings.
const openCalendarDate=(y,m,d,view='day view')=>{
 if(document.documentElement.getAttribute('data-jiji-layout-edit')==='1')return;
 if(![y,m,d].every(Number.isInteger)||y<1||y>9999||m<0||m>11||d<1||d>31)return;
 const date=new Date(y,m,d,12,0,0);
 if(date.getFullYear()!==y||date.getMonth()!==m||date.getDate()!==d)return;
 const mode=view==='month view'?'month view':'day view';
 const script=`var cal = Application("Calendar"); cal.activate(); cal.switchView({to: "${mode}"}); cal.viewCalendar({at: new Date(${y}, ${m}, ${d}, 12, 0, 0)});`;
 return run("/usr/bin/osascript -l JavaScript -e '"+script+"'").catch(error=>{
  console.error('Jiji Calendar 날짜 이동 실패 (자동화 권한 확인):',error);
  return run('/usr/bin/open -a Calendar').catch(e=>console.error(e));
 });
};
const statusLabel=s=>({ok:'일정이 있는 날에 점이 표시됩니다',loading:'캘린더 연결 중',denied:'시스템 설정에서 Jiji Calendar의 캘린더 접근을 허용하세요',error:'캘린더 읽기 실패',unsupported:'macOS 14 이상 필요'}[s]||'캘린더 연결 중');
export const refreshFrequency=1000;
export const className=`top:28px; font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif; color:#f8f1f7; width:320px; right:110px; text-shadow:0 1px 2px #182b5530; .glass{box-sizing:border-box;position:relative;overflow:hidden;border-radius:21px;border:1px solid rgba(235,244,255,.26);box-shadow:0 8px 24px #11234344,inset 0 1px 1px #ffffff26,inset 0 -1px 1px #ffffff12;} button{font:inherit;cursor:pointer;color:inherit;border:0;} button:focus-visible,input:focus-visible{outline:2px solid #fbc5d1;outline-offset:2px;}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;}.glass{height:156px;}.calendar{padding:11px 12px;background:linear-gradient(155deg,#426ba3d9 0%,#506c9bd9 62%,#b0809dd9 100%);}.scenery{position:absolute;bottom:0;left:0;width:100%;height:39px;background:url(data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAzMjAgOTAiPjxkZWZzPjxsaW5lYXJHcmFkaWVudCBpZD0iaCIgeDI9IjAiIHkyPSIxIj48c3RvcCBzdG9wLWNvbG9yPSIjMjUzZTcwIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMTgyZDUyIi8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+PHBhdGggZD0iTTAgOTBWNzhMMTMgNzAgMjMgNzUgMzYgNTggNDkgNzAgNjEgNjIgNzEgNzMgODYgNjUgMTAxIDczIDExMiA2MiAxMzAgNzIgMTQ1IDU3IDE1OCA3MCAxNzMgNjQgMTg1IDcxIDE5OSA1MSAyMTUgNjQgMjI2IDUwIDI0MCA2MSAyNTEgNDggMjY4IDU2IDI4MCAzOCAyOTQgNTQgMzA5IDQwIDMyMCA0NlY5MFoiIGZpbGw9IiMzOTRkODAiIG9wYWNpdHk9Ii42NSIvPjxwYXRoIGQ9Ik0wIDkwVjg2SDE0Vjc2TDI1IDY4IDM2IDc2VjkwSDQ4VjgwTDU4IDcxIDcyIDgwVjkwSDg4Vjc5TDEwMSA2NyAxMTQgNzlWOTBIMTI4Vjc4TDE0MyA2OCAxNTggNzhWOTBIMTc0VjcyTDE4OSA2MCAyMDUgNzJWOTBIMjE2VjY0TDIzMCA1MiAyNDQgNjRWOTBIMjUyVjQxSDI1OFYzMUwyNjYgMTAgMjc0IDMxVjQxSDI4MFY5MEgyODdWNjVMMzAzIDQ5IDMyMCA2NVY5MFoiIGZpbGw9IiMxYzMxNTgiLz48ZyBmaWxsPSIjZjdiZjg3IiBvcGFjaXR5PSIuOSI+PHJlY3QgeD0iMjQiIHk9Ijc5IiB3aWR0aD0iMyIgaGVpZ2h0PSI1Ii8+PHJlY3QgeD0iMTAxIiB5PSI4MSIgd2lkdGg9IjQiIGhlaWdodD0iNSIvPjxyZWN0IHg9IjE0MSIgeT0iODAiIHdpZHRoPSI0IiBoZWlnaHQ9IjUiLz48cmVjdCB4PSIxODYiIHk9Ijc0IiB3aWR0aD0iNSIgaGVpZ2h0PSI3Ii8+PHJlY3QgeD0iMjI4IiB5PSI2OSIgd2lkdGg9IjUiIGhlaWdodD0iOCIvPjxyZWN0IHg9IjI2MyIgeT0iNDgiIHdpZHRoPSI2IiBoZWlnaHQ9IjkiLz48Y2lyY2xlIGN4PSIyNjYiIGN5PSIzNyIgcj0iMyIvPjxyZWN0IHg9IjMwMCIgeT0iNzAiIHdpZHRoPSI1IiBoZWlnaHQ9IjgiLz48L2c+PC9zdmc+) center bottom/100% auto no-repeat;opacity:.84;pointer-events:none;}.month{position:relative;font-size:13px;font-weight:650;margin-bottom:7px;}.days{position:relative;display:grid;grid-template-columns:repeat(7,1fr);grid-auto-rows:16px;text-align:center;font-size:10px;font-weight:500;}.days span{display:grid;place-items:center;}.dow{font-size:9px;opacity:.72;}.today{background:#83b8ef;border-radius:50%;color:#fff;box-shadow:0 2px 6px #27457255;font-weight:700;width:17px;height:17px;justify-self:center;}.clock{display:flex;align-items:center;justify-content:center;background:linear-gradient(150deg,#315c93d9,#244675db);}.clock svg{filter:drop-shadow(0 4px 6px #152b4a55);}.digital{position:absolute;bottom:5px;font-size:10px;letter-spacing:1px;opacity:.75;}.open{background:transparent;text-align:left;padding:0;display:block;width:100%;}
.days .day{position:relative;line-height:1;}.days button.day{display:grid;place-items:center;background:transparent;padding:0;min-width:0;min-height:0;box-sizing:border-box;border-radius:5px;text-shadow:inherit;}.days button.today{background:#83b8ef;border-radius:50%;font-weight:700;}.days button.day:hover{background:#ffffff24;}.days button.today:hover{background:#9cc9f5;}.days button.day:active{background:#ffffff40;}.days button.day:focus-visible{outline:1px solid #fbc5d1;outline-offset:-1px;}.days button.has-event{padding-bottom:2px;}.days .has-event:after{content:"";position:absolute;bottom:-1px;left:50%;width:3px;height:3px;border-radius:50%;background:#ffd6af;transform:translateX(-50%);box-shadow:0 0 3px #ffccae88;}.days .today.has-event:after{background:#fff4d9;bottom:0;}.days .has-event{padding-bottom:2px;box-sizing:border-box;}.calendar-status{float:right;font-size:9px;font-weight:400;color:#ffe2bd;}
${layoutCSS}
`;
const calendarLayout=makeLayout('calendar','달력');
const clockLayout=makeLayout('clock','시계');
export const render=(state)=>{
 const data=state.calendar||{status:"loading",days:{}},days=data.status==="ok"?data.days:{},now=new Date(state.now||Date.now()),y=now.getFullYear(),m=now.getMonth(),d=now.getDate(),off=new Date(y,m,1).getDay(),n=new Date(y,m+1,0).getDate();
 const point=(a,r)=>[65+Math.sin(a*Math.PI/180)*r,65-Math.cos(a*Math.PI/180)*r];
 const hand=(a,r,w,c)=>{const [x,z]=point(a,r);return <line x1="65" y1="65" x2={x} y2={z} stroke={c} strokeWidth={w} strokeLinecap="round"/>;};
 const pad=x=>String(x).padStart(2,'0');
 return <div className="grid jiji-clock-grid"><Movable layout={calendarLayout}><div className="glass calendar"><div className="scenery"/><button className="month open" title={statusLabel(data.status)+" · 캘린더 열기"} onClick={()=>openCalendarDate(y,m,d,'month view')}>{y}년 {m+1}월{data.status!=="ok"?<span className="calendar-status" title={statusLabel(data.status)}>{data.status==="loading"?"…":"!"}</span>:null}</button><div className="days">{['일','월','화','수','목','금','토'].map((x,i)=><span key={'w'+i} className="dow">{x}</span>)}{Array.from({length:Math.ceil((off+n)/7)*7},(_,i)=>i-off+1).map((x,i)=>{const valid=x>0&&x<=n,count=valid?Number(days[dateKey(y,m,x)]||0):0;return valid?<button type="button" key={i} className={'day '+(x===d?'today ':'')+(count>0?'has-event':'')} title={`${m+1}월 ${x}일 · ${data.status==="ok"?`일정 ${count}개 · `:""}캘린더 열기`} aria-label={`${y}년 ${m+1}월 ${x}일 캘린더 열기`} onClick={()=>openCalendarDate(y,m,x)}>{x}</button>:<span key={i} aria-hidden="true"/>;})}</div></div></Movable><Movable layout={clockLayout}><div className="glass clock"><svg viewBox="0 0 130 130" width="135" height="135" aria-label="아날로그 시계"><defs><radialGradient id="jiji-dial"><stop stopColor="#fff5e9"/><stop offset="1" stopColor="#e9d7c8"/></radialGradient></defs><circle cx="65" cy="65" r="61" fill="url(#jiji-dial)" stroke="#f5e7d7" strokeWidth="1.5"/>{Array.from({length:60},(_,i)=>{const [x1,y1]=point(i*6,i%5===0?52:56),[x2,y2]=point(i*6,59);return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#77675e" strokeWidth={i%5===0?1.2:.6} opacity=".7"/>;})}{Array.from({length:12},(_,i)=>i+1).map(x=>{const [a,b]=point(x*30,44);return <text key={x} x={a} y={b+4} fill="#40352f" textAnchor="middle" fontSize="12" fontWeight="600">{x}</text>;})}{hand(now.getHours()*30+now.getMinutes()*.5,27,4.5,'#3c3737')}{hand(now.getMinutes()*6+now.getSeconds()*.1,48,3,'#3c3737')}{hand(now.getSeconds()*6,51,1.1,'#df863c')}<circle cx="65" cy="65" r="3" fill="#d98b45" stroke="#76573f"/></svg><div className="digital">{pad(now.getHours())}:{pad(now.getMinutes())}</div></div></Movable></div>;
};
