import { publishSignal } from './lib/companion-data.js';
import { Movable, makeLayout, layoutCSS } from './lib/layout.jsx';
import { run } from 'uebersicht';
const dir='"$HOME/Library/Application Support/Jiji Desktop/Jiji-data"';
const file=dir+'/focus.json';
const quote=s=>"'"+String(s).replace(/'/g,"'\"'\"'")+"'";
const pad=n=>String(n).padStart(2,'0');
export const dayKey=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const dayAt=n=>dayKey(new Date(n));
const minute=60000;
const maxMinute=120;
const minValue=(n,min,max,fallback)=>Number.isInteger(n)&&n>=min&&n<=max?n:fallback;
export const fresh=()=>({version:1,focus:25,rest:5,phase:'focus',remaining:25*minute,started:null,days:{}});
const duration=m=>(m.phase==='focus'?m.focus:m.rest)*minute;
export const normalize=m=>{
 if(!m||m.version!==1||typeof m!=='object')return fresh();
 const focus=minValue(m.focus,1,maxMinute,25),rest=minValue(m.rest,1,60,5),phase=m.phase==='rest'?'rest':'focus';
 const limit=(phase==='focus'?focus:rest)*minute;
 const remaining=Number.isFinite(m.remaining)?Math.max(0,Math.min(limit,m.remaining)):limit;
 const started=Number.isFinite(m.started)&&m.started>0&&remaining>0?m.started:null;
 const days={};
 if(m.days&&typeof m.days==='object')Object.keys(m.days).filter(k=>/^\d{4}-\d{2}-\d{2}$/.test(k)).sort().slice(-90).forEach(k=>{const d=m.days[k];if(d&&Number.isFinite(d.ms)&&d.ms>=0&&Number.isInteger(d.sessions)&&d.sessions>=0)days[k]={ms:d.ms,sessions:d.sessions};});
 return {version:1,focus,rest,phase,remaining:remaining||limit,started,days};
};
const elapsed=(m,now)=>m.started===null?0:Math.max(0,Math.min(m.remaining,now-m.started));
export const timeLeft=(m,now)=>Math.max(0,m.remaining-elapsed(m,now));
const addSegment=(days,start,end,completed=false)=>{
 const result={...days};
 let t=start;
 while(t<end){const date=new Date(t),next=new Date(date.getFullYear(),date.getMonth(),date.getDate()+1).getTime();const stop=Math.min(end,next);if(stop<=t)break;const k=dayAt(t),d=result[k]||{ms:0,sessions:0};result[k]={...d,ms:d.ms+stop-t};t=stop;}
 if(completed){const k=dayAt(end),d=result[k]||{ms:0,sessions:0};result[k]={...d,sessions:d.sessions+1};}
 return Object.fromEntries(Object.keys(result).sort().slice(-90).map(k=>[k,result[k]]));
};
const stop=(m,now,complete=false)=>{
 if(m.started===null)return m;
 const spent=elapsed(m,now),end=m.started+spent;
 const days=m.phase==='focus'?addSegment(m.days,m.started,end,complete):m.days;
 return {...m,days,remaining:m.remaining-spent,started:null};
};
// Finish exactly once at the scheduled deadline. The next phase waits for Start.
export const settle=(m,now)=>{
 if(m.started===null||timeLeft(m,now)>0)return m;
 const done=stop(m,now,true),phase=m.phase==='focus'?'rest':'focus';
 return {...done,phase,remaining:(phase==='focus'?m.focus:m.rest)*minute};
};
export const action=(input,type,now,value)=>{
 const m=settle(input,now);
 if(type==='start')return m.started!==null?m:{...m,started:now};
 if(type==='pause')return stop(m,now);
 if(type==='reset'){const s=stop(m,now);return {...s,remaining:duration(s)};}
 if(type==='phase'){if(m.started!==null)return m;const phase=value==='rest'?'rest':'focus';if(phase===m.phase)return m;return {...m,phase,remaining:(phase==='focus'?m.focus:m.rest)*minute};}
 if(type==='settings'&&m.started===null){const focus=minValue(Number(value.focus),1,maxMinute,m.focus),rest=minValue(Number(value.rest),1,60,m.rest);return {...m,focus,rest,remaining:(m.phase==='focus'?focus:rest)*minute};}
 return m;
};
export const stats=(m,now)=>{
 const days=m.phase==='focus'&&m.started!==null?addSegment(m.days,m.started,m.started+elapsed(m,now)):m.days;
 const today=days[dayAt(now)]||{ms:0,sessions:0};
 const week=Array.from({length:7},(_,i)=>{const d=new Date(now);d.setDate(d.getDate()-6+i);const k=dayKey(d);return {key:k,label:['일','월','화','수','목','금','토'][d.getDay()],ms:(days[k]||{}).ms||0};});
 return {...today,week};
};
export const formatTime=ms=>{const n=Math.max(0,Math.ceil(ms/1000));return `${pad(Math.floor(n/60))}:${pad(n%60)}`;};
const formatTotal=ms=>{const n=Math.floor(ms/minute);return n>=60?`${Math.floor(n/60)}시간 ${n%60}분`:`${n}분`;};
let model=null,loading=false,queue=Promise.resolve(),saveVersion=0,dirty=false;
export const initialState={model:fresh(),now:Date.now(),ready:false,error:'',editing:false,focus:'25',rest:'5'};
export const updateState=(e,s)=>{
 if(e.type==='snapshot')return {...s,model:e.model,now:e.now,ready:true};
 if(e.type==='status')return {...s,error:e.error};
 if(e.type==='edit')return {...s,editing:true,focus:String(s.model.focus),rest:String(s.model.rest)};
 if(e.type==='cancel')return {...s,editing:false};
 if(e.type==='field')return {...s,[e.key]:e.value};
 if(e.type==='close')return {...s,editing:false};
 return s;
};
const snapshot=(dispatch,now=Date.now())=>{publishSignal('focus',{active:model.phase==='focus'&&model.started!==null&&timeLeft(model,now)>0,at:now});dispatch({type:'snapshot',model,now});};
const persist=dispatch=>{
 const data=JSON.stringify(model),ticket=++saveVersion;dirty=false;
 queue=queue.catch(()=>{}).then(()=>run('/bin/mkdir -p '+dir+' && tmp=$(/usr/bin/mktemp '+dir+'/.focus.XXXXXX) && ( /usr/bin/printf %s '+quote(data)+' > "$tmp" && /bin/mv -f "$tmp" '+file+' || { /bin/rm -f "$tmp"; exit 1; } )')).then(()=>{if(ticket===saveVersion)dispatch({type:'status',error:''});}).catch(()=>{if(ticket===saveVersion){dirty=true;dispatch({type:'status',error:'저장 실패 · 자동 재시도'});}});
};
export const refreshFrequency=1000;
let lastRetry=0;
export const command=dispatch=>{
 if(model===null){if(loading)return;loading=true;return run('if [ -e '+file+' ]; then /bin/cat '+file+'; else /bin/echo null; fi').then(raw=>{let parsed;try{parsed=JSON.parse(raw);}catch(e){throw Error('invalid data');}model=normalize(parsed);const now=Date.now(),next=settle(model,now);if(next!==model){model=next;persist(dispatch);}snapshot(dispatch,now);dispatch({type:'status',error:''});}).catch(()=>dispatch({type:'status',error:'기록 읽기 실패 · 다시 시도 중'})).finally(()=>{loading=false;});}
 const now=Date.now(),next=settle(model,now);if(next!==model){model=next;persist(dispatch);}else if(dirty&&now-lastRetry>10000){lastRetry=now;persist(dispatch);}snapshot(dispatch,now);
};
const interact=(type,dispatch,value)=>{if(!model||document.documentElement.getAttribute('data-jiji-layout-edit')==='1')return;const now=Date.now();const next=action(model,type,now,value);if(next!==model){model=next;persist(dispatch);}snapshot(dispatch,now);};
export const className=`top:207px;left:32px;width:322px;color:#55463f;font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif; .glass{position:relative;box-sizing:border-box;height:194px;overflow:hidden;border:1px solid #fff3da9c;border-radius:21px;padding:12px 14px;background:linear-gradient(135deg,#f3e4ccf2,#dbc8b9f2 56%,#c9b2b4ed);box-shadow:0 8px 24px #11234344,inset 0 1px 1px #ffffff85;} .heading{display:flex;justify-content:space-between;align-items:center;font-size:12px;font-weight:700;letter-spacing:-.3px;} button{font:inherit;border:0;border-radius:7px;cursor:pointer;color:#654c46;background:#fff5e580;padding:4px 7px;}button:hover{background:#fff7e9;}button:disabled{opacity:.45;cursor:default;} .main{display:flex;align-items:center;gap:10px;margin-top:6px;} .dial{flex:0 0 105px;width:105px;height:105px;} .detail{flex:1;min-width:0;} .tabs{display:flex;gap:4px;margin-bottom:6px;font-size:10px;} .tabs .selected{background:#a65e6e;color:#fff5ed;} .statlabel{font-size:10px;color:#79645c;} .total{font-size:19px;line-height:1.35;font-weight:700;letter-spacing:-.6px;} .sessions{font-size:10px;color:#79645c;} .buttons{display:flex;gap:5px;margin-top:8px;font-size:10px;} .buttons .primary{background:#a65e6e;color:#fff7ec;font-weight:700;min-width:56px;} .week{display:flex;align-items:flex-end;gap:5px;height:28px;margin-top:3px;} .day{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:2px;height:27px;font-size:8px;color:#78605b;} .bar{width:70%;max-width:20px;border-radius:3px 3px 1px 1px;background:#ae8797;min-height:2px;} .day:last-child .bar{background:#a65e6e;} .foot{font-size:9px;position:absolute;bottom:9px;left:14px;color:#795d57;} .settings{display:grid;gap:8px;margin-top:13px;font-size:11px;} .settings label{display:flex;align-items:center;justify-content:space-between;} .settings input{width:74px;padding:5px 6px;border:1px solid #bca89c;border-radius:6px;color:#58463e;background:#fff4e7;font:inherit;} .actions{display:flex;gap:5px;} ${layoutCSS}`;
const layout=makeLayout('focus','집중 타이머');
const Dial=({m,now})=>{const left=timeLeft(m,now),ratio=Math.max(0,Math.min(1,left/duration(m))),color=m.phase==='focus'?'#a65e6e':'#648c76';return <svg className="dial" viewBox="0 0 110 110" aria-label={formatTime(left)}><circle cx="55" cy="55" r="47" fill="#fff3df70" stroke="#bda99b" strokeWidth="1"/><circle cx="55" cy="55" r="41" fill="none" stroke="#bca99c77" strokeWidth="4"/><circle cx="55" cy="55" r="41" fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" strokeDasharray={`${ratio*257.61} 257.61`} transform="rotate(-90 55 55)"/><text x="55" y="56" fontSize="24" fontWeight="650" textAnchor="middle" fill="#57463f" style={{fontVariantNumeric:'tabular-nums'}}>{formatTime(left)}</text><text x="55" y="70" fontSize="9" letterSpacing="1.5" textAnchor="middle" fill="#8e7066">{m.phase==='focus'?'FOCUS':'REST'}</text><path d="M45 83q-3-7 4-7l2-5 4 4 4-4 2 5q7 0 4 7q-3 5-10 5t-10-5z" fill="#57463f"/><circle cx="51" cy="81" r="1.4" fill="#fff3dd"/><circle cx="59" cy="81" r="1.4" fill="#fff3dd"/></svg>;};
export const render=(s,dispatch)=>{const m=s.model,st=stats(m,s.now),peak=Math.max(minute,...st.week.map(d=>d.ms));return <Movable layout={layout}><div className="glass"><div className="heading"><span>지지와 함께 집중하기</span>{!s.editing?<button title="집중 시간 설정" disabled={!s.ready||m.started!==null} onClick={()=>dispatch({type:'edit'})}>⚙</button>:null}</div>{s.editing?<form className="settings" onSubmit={e=>{e.preventDefault();if(!Number.isInteger(Number(s.focus))||Number(s.focus)<1||Number(s.focus)>120||!Number.isInteger(Number(s.rest))||Number(s.rest)<1||Number(s.rest)>60)return;interact('settings',dispatch,{focus:s.focus,rest:s.rest});dispatch({type:'close'});}}><label>집중 시간 (분)<input type="number" min="1" max="120" required value={s.focus} onChange={e=>dispatch({type:'field',key:'focus',value:e.target.value})}/></label><label>휴식 시간 (분)<input type="number" min="1" max="60" required value={s.rest} onChange={e=>dispatch({type:'field',key:'rest',value:e.target.value})}/></label><div className="actions"><button type="submit">저장</button><button type="button" onClick={()=>dispatch({type:'cancel'})}>취소</button></div></form>:<div><div className="main"><Dial m={m} now={s.now}/><div className="detail"><div className="tabs"><button className={m.phase==='focus'?'selected':''} disabled={!s.ready||m.started!==null} onClick={()=>interact('phase',dispatch,'focus')}>집중</button><button className={m.phase==='rest'?'selected':''} disabled={!s.ready||m.started!==null} onClick={()=>interact('phase',dispatch,'rest')}>휴식</button></div><div className="statlabel">오늘의 집중 시간</div><div className="total">{formatTotal(st.ms)}</div><div className="sessions">완료 {st.sessions}회 · 최근 7일</div><div className="buttons"><button className="primary" disabled={!s.ready} onClick={()=>interact(m.started===null?'start':'pause',dispatch)}>{m.started===null?'▶ 시작':'Ⅱ 정지'}</button><button disabled={!s.ready} onClick={()=>interact('reset',dispatch)}>↺ 초기화</button></div></div></div><div className="week">{st.week.map(d=><div className="day" key={d.key} title={`${d.key} · ${formatTotal(d.ms)}`}><div className="bar" style={{height:Math.max(2,Math.round(d.ms/peak*15))+'px',opacity:d.ms?1:.35}}/><span>{d.label}</span></div>)}</div></div>}<div className="foot">{s.error||(!s.ready?'기록 불러오는 중…':s.editing?'실행 중에는 설정을 변경할 수 없어요':'다음 단계는 직접 시작 · 기록 자동 저장')}</div></div></Movable>;};
