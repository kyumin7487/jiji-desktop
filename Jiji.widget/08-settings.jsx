import { helper,setEconomy } from './lib/performance.js';
import { run } from 'uebersicht';
import { setEditMode, resetLayout, syncLayout } from './lib/layout.jsx';
import { widgetNames,themeNames,defaultWidget,freshPreferences,normalizePreferences,loadPreferences,savePreferences,previewPreferences,readPreferences,validateLink } from './lib/preferences.js';
import {parseAction,parseDisplayAction,executePreset,report,modes} from './lib/presets.js';
export const refreshFrequency=1000;
let lastEco=false;
let loaded=false,loading=false,saving=false,polling=false,lastCommand='',lastActive=false,panelOpen=false;
const ecoPath='"$HOME/Library/Application Support/Jiji Desktop/Jiji-data/economy.txt"';
const menuPath='"$HOME/Library/Application Support/Jiji Desktop/Jiji-data/menu-bridge.json"';
// Heartbeat disappears on quit and expires on crash; only known actions are accepted.
export const decodeMenu=(raw,now=Date.now())=>{
 try{const x=JSON.parse(raw);const age=now-x.heartbeat;
 if(!Number.isFinite(age)||age < -5000||age>15000)return {active:false,action:null};
 const c=x.command, valid=c&&typeof c.id==='string'&&(['settings','edit','done'].includes(c.action)||parseAction(c.action))&&Number.isFinite(c.at)&&now-c.at>=-5000&&now-c.at<=20000;
 return {active:x.hideLauncher===true,action:valid?c:null};
 }catch(e){return {active:false,action:null};}
};
const pollMenu=dispatch=>{
 if(polling)return;polling=true;
 return run('(/bin/cat '+menuPath+' 2>/dev/null || /bin/echo null); /usr/bin/printf \"\\n__JIJI_ECO__\\n\"; /bin/cat '+ecoPath+' 2>/dev/null || true').then(raw=>{
 const parts=String(raw).split('\n__JIJI_ECO__\n');const eco=(parts[1]||'').trim()==='1';setEconomy(eco);if(eco!==lastEco){lastEco=eco;dispatch({type:'economy',value:eco});}
 const m=decodeMenu(parts[0]);
 if(m.active!==lastActive){lastActive=m.active;dispatch({type:'menuActive',value:m.active});}
 if(m.action&&m.action.id!==lastCommand&&!saving){
 const display=parseDisplayAction(m.action.action);
 if(display&&(panelOpen||(typeof document!=='undefined'&&document.documentElement.getAttribute('data-jiji-layout-edit')==='1')))return;
 lastCommand=m.action.id;
 if(m.action.action==='settings')dispatch({type:'menuOpen'});
 else if(parseAction(m.action.action))return applyMode(m.action.action,dispatch);
 else setEditMode(m.action.action==='edit');
 }
 }).catch(()=>{if(lastActive){lastActive=false;dispatch({type:'menuActive',value:false});}}).finally(()=>{polling=false;});
};
export const initialState={ready:false,open:false,economy:false,menuActive:false,tab:'widgets',id:'calendar',slot:0,saved:freshPreferences(),draft:freshPreferences(),error:'',busy:false,confirmReset:false,confirmPreset:null};
export const updateState=(e,s)=>{
 switch(e.type){
 case 'economy':return {...s,economy:e.value};
 case 'loaded':return {...s,ready:true,saved:e.p,draft:e.p,error:''};
 case 'presetApplied':return {...s,busy:false,saved:e.p,draft:e.p,open:false,error:'',confirmReset:false};
 case 'presetNotice':return {...s,busy:false,error:e.message};
 case 'menuActive':return {...s,menuActive:e.value};
 case 'menuOpen':return s.open?s:{...s,open:true,tab:'widgets',draft:s.saved,error:'',confirmReset:false};
 case 'open':return {...s,open:true,tab:'widgets',draft:s.saved,error:'',confirmReset:false};
 case 'close':return {...s,open:false,draft:s.saved,error:'',confirmReset:false};
 case 'tab':return {...s,tab:e.tab,confirmReset:false,confirmPreset:null};
 case 'confirmPreset':return {...s,confirmPreset:e.id};
 case 'id':return {...s,id:e.id};
 case 'slot':return {...s,slot:e.slot};
 case 'draft':return {...s,draft:e.p,error:'',confirmReset:false};
 case 'busy':return {...s,busy:true,error:'',confirmPreset:null};
 case 'saved':return {...s,busy:false,saved:e.p,draft:e.p,open:false,error:'',confirmReset:false};
 case 'error':return {...s,busy:false,error:e.message};
 case 'confirm':return {...s,confirmReset:true};
 default:return s;
 }
};
export const command=dispatch=>{
 if(loaded)return pollMenu(dispatch);if(loading)return;loading=true;
 return loadPreferences().then(p=>{loaded=true;previewPreferences(p);dispatch({type:'loaded',p});return pollMenu(dispatch);}).catch(()=>dispatch({type:'error',message:'설정 읽기 실패 · 자동 재시도 중'})).finally(()=>{loading=false;});
};
const applyMode=async(action,dispatch)=>{
 if(saving)return;saving=true;dispatch({type:'busy'});
 try{const r=await executePreset(action);if(r.preferences)dispatch({type:'presetApplied',p:r.preferences});else dispatch({type:'presetNotice',message:r.message});await report(r.message);}
 catch(e){const message=e.message||'프리셋 처리 실패';dispatch({type:'error',message});try{await report(message,false);}catch(_){} }
 finally{saving=false;}
};
const syncScreen=async(dispatch)=>{if(saving)return;saving=true;dispatch({type:'busy'});try{const n=await syncLayout();dispatch({type:'presetNotice',message:n?`${n}개 위젯 동기화 완료 · 다른 화면에 잠시 후 반영됩니다.`:'현재 화면에 표시된 위젯이 없습니다.'});}catch(e){dispatch({type:'error',message:e.message||'위치 동기화 실패'});}finally{saving=false;}};
const maintenance=async(action,dispatch)=>{if(saving)return;saving=true;dispatch({type:'busy'});try{const raw=await run(helper+' '+action);if(action.startsWith('economy ')){const value=action.endsWith('1');lastEco=value;setEconomy(value);dispatch({type:'economy',value});}dispatch({type:'presetNotice',message:String(raw).trim()||'완료'});}catch(e){dispatch({type:'error',message:'작업 실패 · 터미널 진단 명령을 확인하세요.'});}finally{saving=false;}};
const update=(p,dispatch)=>{previewPreferences(p);dispatch({type:'draft',p});};
const changeWidget=(s,dispatch,patch)=>update({...s.draft,widgets:{...s.draft.widgets,[s.id]:{...s.draft.widgets[s.id],...patch}}},dispatch);
const changeLink=(s,dispatch,patch)=>{const links=s.draft.links.map((x,i)=>i===s.slot?{...x,...patch}:x);update({...s.draft,links},dispatch);};
const close=(s,dispatch)=>{if(saving)return;previewPreferences(s.saved);dispatch({type:'close'});};
const save=(s,dispatch)=>{
 if(saving)return;
 const p=normalizePreferences(s.draft);
 for(let i=0;i<p.links.length;i++){const error=validateLink(p.links[i]);if(error){dispatch({type:'tab',tab:'links'});dispatch({type:'slot',slot:i});dispatch({type:'error',message:`바로가기 ${i+1}: ${error}`});return;}}
 saving=true;dispatch({type:'busy'});
 return savePreferences(p).then(()=>{previewPreferences(p);dispatch({type:'saved',p});}).catch(()=>dispatch({type:'error',message:'설정 저장 실패 · 다시 시도해 주세요.'})).finally(()=>{saving=false;});
};
export const className=`bottom:24px;left:24px;z-index:2000;font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif;color:#faf1f3;font-size:12px; .jiji-settings{position:relative;width:max-content;max-width:calc(100vw - 48px);}button,select,input{font:inherit;box-sizing:border-box;}button{cursor:pointer;color:inherit;border:0;}button:disabled{opacity:.45;cursor:default;}button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid #ffd1e0;outline-offset:2px;}.launcher{display:flex;align-items:center;gap:8px;background:linear-gradient(145deg,#435c85ed,#283b60ed);border:1px solid #a9bddc77;border-radius:13px;padding:9px 13px;box-shadow:0 6px 22px #17274455,inset 0 1px 0 #ffffff30;font-size:11px;letter-spacing:.15px;}.menu-managed .launcher{display:none;}.menu-managed .panel{bottom:0;}.launcher .spark{color:#ffd4ac;font-size:14px;}.panel{box-sizing:border-box;position:absolute;bottom:42px;left:0;width:355px;max-width:calc(100vw - 48px);max-height:calc(100vh - 100px);overflow:auto;scrollbar-width:thin;border:1px solid #b5c1e078;border-radius:21px;padding:17px;background:linear-gradient(155deg,#354f78fa,#4f5078fa 53%,#66536ffa);box-shadow:0 18px 45px #12203999,inset 0 1px 0 #ffffff25;}.top{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;}.eyebrow{font-size:9px;letter-spacing:1.5px;color:#d5cce5;}.heading{font-size:18px;font-weight:700;margin-top:3px;}.close{background:#ffffff18;border-radius:8px;padding:5px 9px;}.tabs{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;padding:3px;background:#182d5055;border-radius:10px;margin-bottom:13px;}.tabs button{background:transparent;color:#ded9ee;padding:7px 4px;border-radius:7px;font-size:11px;}.tabs .active{background:#a8aed34d;color:white;font-weight:650;}.widget-grid{display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-bottom:13px;}.widget-grid button{display:flex;align-items:center;justify-content:space-between;text-align:left;padding:7px 8px;background:#ffffff0d;border:1px solid #ffffff12;border-radius:8px;font-size:10px;}.widget-grid button.active{background:#bdc9e83d;border-color:#d9dff476;}.dot{width:6px;height:6px;border-radius:50%;background:#b6d5be;flex:none;}.dot.off{background:#ffffff33;}.section{border:1px solid #ffffff20;background:#172a4727;border-radius:12px;padding:11px;}.section-title{font-weight:700;margin-bottom:10px;}.line{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:8px 0;color:#f4edf8;font-size:11px;}.line:first-child{margin-top:0;}.line:last-child{margin-bottom:0;}.line input[type=checkbox]{accent-color:#db9fb9;width:16px;height:16px;}.range{width:100%;accent-color:#e4a8bb;display:block;margin:1px 0 8px;}.value{color:#f9d3c7;font-variant-numeric:tabular-nums;}.select,.field{background:#1b2c4c80;color:#fff;border:1px solid #c1c3dc42;border-radius:7px;padding:7px 8px;min-width:0;width:100%;}.select option{background:#34415e;color:#fff;}.slot-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin-bottom:10px;}.slot-grid button{background:#ffffff15;border-radius:8px;padding:7px;}.slot-grid .active{background:#e0b3c5;color:#513b54;font-weight:700;}.form-label{display:block;margin:8px 0 4px;font-size:10px;color:#e2d8ed;}.hint{font-size:10px;line-height:1.5;color:#dcd4e9;margin-top:9px;}.action{background:#ffffff17;border:1px solid #ffffff26;border-radius:8px;padding:8px 10px;text-align:center;font-size:11px;}.full{width:100%;margin-top:8px;}.footer{display:flex;gap:7px;margin-top:13px;}.footer button{flex:1;}.primary{background:#e7b3c5;color:#513b54;font-weight:700;}.error{margin-top:8px;color:#ffd6b8;font-size:10px;line-height:1.5;}.reset{color:#f8c9c5;}.divider{height:1px;background:#ffffff20;margin:12px 0;}`;
const ids=Object.keys(widgetNames);
export const render=(s,dispatch)=>{
 panelOpen=s.open;
 const w=s.draft.widgets[s.id],link=s.draft.links[s.slot];
 return <div className={"jiji-settings"+(s.menuActive?" menu-managed":"")}><button className="launcher" disabled={!s.ready||s.busy} title="Jiji Desktop 통합 설정" onClick={()=>s.open?close(s,dispatch):dispatch({type:'open'})}><span className="spark">✦</span><span>Jiji Desktop</span><span>⚙ {s.ready?'설정':'불러오는 중'}</span></button>{!s.ready&&s.error?<div className="error">{s.error}</div>:null}{s.open?<div className="panel" role="dialog" aria-label="Jiji Desktop 설정"><div className="top"><div><div className="eyebrow">JIJI DESKTOP · TWILIGHT</div><div className="heading">나만의 작업실</div></div><button className="close" disabled={s.busy} onClick={()=>close(s,dispatch)}>닫기 ×</button></div><div className="tabs">{[['widgets','위젯'],['links','바로가기'],['layout','배치'],['presets','프리셋'],['maintenance','관리']].map(([tab,label])=><button key={tab} disabled={s.busy} className={s.tab===tab?'active':''} onClick={()=>dispatch({type:'tab',tab})}>{label}</button>)}</div>
 {s.tab==='widgets'?<div><div className="widget-grid">{ids.map(id=><button key={id} disabled={s.busy} className={s.id===id?'active':''} onClick={()=>dispatch({type:'id',id})}>{widgetNames[id]}<span className={'dot '+(s.draft.widgets[id].visible?'':'off')}/></button>)}</div><div className="section"><div className="section-title">{widgetNames[s.id]}</div><label className="line">위젯 표시<input type="checkbox" checked={w.visible} disabled={s.busy} onChange={e=>changeWidget(s,dispatch,{visible:e.target.checked})}/></label><label className="line">크기<span className="value">{w.scale}%</span></label><input aria-label="위젯 크기" className="range" type="range" min="70" max="150" step="5" value={w.scale} disabled={s.busy} onChange={e=>changeWidget(s,dispatch,{scale:Number(e.target.value)})}/><label className="line">투명도<span className="value">{w.opacity}%</span></label><input aria-label="위젯 투명도" className="range" type="range" min="25" max="100" step="5" value={w.opacity} disabled={s.busy} onChange={e=>changeWidget(s,dispatch,{opacity:Number(e.target.value)})}/><label className="form-label" htmlFor="jiji-theme-select">색감</label><select id="jiji-theme-select" className="select" value={w.theme} disabled={s.busy} onChange={e=>changeWidget(s,dispatch,{theme:e.target.value})}>{Object.entries(themeNames).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select><button className="action full" disabled={s.busy} onClick={()=>changeWidget(s,dispatch,defaultWidget())}>이 위젯 기본 설정</button></div><div className="hint">변경 사항은 즉시 미리보기됩니다. 크기를 변경하면 배치 편집으로 간격을 다시 맞춰 주세요.</div></div>:s.tab==='links'?<div><div className="slot-grid">{s.draft.links.map((_,i)=><button key={i} disabled={s.busy} className={s.slot===i?'active':''} onClick={()=>dispatch({type:'slot',slot:i})}>{i+1}번</button>)}</div><div className="section"><div className="section-title">바로가기 {s.slot+1}</div><label className="form-label" htmlFor="jiji-link-label">표시 이름</label><input className="field" id="jiji-link-label" maxLength="20" value={link.label} disabled={s.busy} onChange={e=>changeLink(s,dispatch,{label:e.target.value})}/><label className="form-label" htmlFor="jiji-link-type">종류</label><select className="select" id="jiji-link-type" value={link.type} disabled={s.busy} onChange={e=>changeLink(s,dispatch,{type:e.target.value,target:''})}><option value="app">앱 실행</option><option value="url">웹사이트</option><option value="folder">폴더 열기</option></select><label className="form-label" htmlFor="jiji-link-target">{link.type==='app'?'앱 이름':link.type==='url'?'웹 주소':'폴더 경로'}</label><input className="field" id="jiji-link-target" maxLength="2048" value={link.target} disabled={s.busy} placeholder={link.type==='app'?'Visual Studio Code':link.type==='url'?'https://example.com':'~/Documents'} onChange={e=>changeLink(s,dispatch,{target:e.target.value})}/><button className="action full" disabled={s.busy} onClick={()=>changeLink(s,dispatch,freshPreferences().links[s.slot])}>이 바로가기 초기화</button></div><div className="hint">앱 이름은 Finder의 응용 프로그램에서 확인하세요. 네 개의 슬롯은 기존 위치를 유지합니다.</div></div>:s.tab==='maintenance'?<div><div className="section"><div className="section-title">성능 및 데이터 관리</div><label className="line">절전 모드<input type="checkbox" checked={s.economy} disabled={s.busy} onChange={e=>maintenance('economy '+(e.target.checked?'1':'0'),dispatch)}/></label><div className="hint">시스템 24초 · 음악 12~30초 · 날씨 30분. 타이머와 달력은 기존 유지.</div><button className="action full" disabled={s.busy} onClick={()=>maintenance('export',dispatch)}>설정 및 기록 백업</button><button className="action full" disabled={s.busy} onClick={()=>maintenance('diagnose',dispatch)}>로컬 진단 실행</button><button className="action full" disabled={s.busy} onClick={()=>run('/usr/bin/open \"$HOME/Library/Application Support/Jiji Desktop/Jiji-backups\"')}>백업 폴더 열기</button><div className="hint">복원은 README의 restore.sh를 사용하세요. 백업에는 개인 할 일과 집중 기록이 포함될 수 있습니다.</div></div></div>:s.tab==='presets'?<div><div className="section"><div className="section-title">작업 모드 · 저장된 설정 기준</div>{Object.entries(modes).map(([id,label])=><div className="line" key={id}><span>{label} 모드</span><span><button className="action" disabled={s.busy} onClick={()=>applyMode('preset-apply-'+id,dispatch)}>적용</button> <button className="action" disabled={s.busy} onClick={()=>s.confirmPreset===id?applyMode('preset-save-'+id,dispatch):dispatch({type:'confirmPreset',id})}>{s.confirmPreset===id?'덮어쓰기 확인':'저장'}</button></span></div>)}</div><button className="action full" disabled={s.busy} onClick={()=>applyMode('preset-undo',dispatch)}>전환 직전 배치 복원</button><div className="hint">먼저 외관 설정을 저장하고 배치 편집을 완료하세요. 적용 시 미저장 외관 변경은 취소됩니다. 일정, 할 일, 바로가기 및 집중 기록은 모드 전환 대상에서 제외됩니다.</div></div>:<div><div className="section"><div className="section-title">스마트 가이드</div><label className="line">정렬선 및 자동 스냅<input type="checkbox" checked={s.draft.snap} disabled={s.busy} onChange={e=>update({...s.draft,snap:e.target.checked},dispatch)}/></label><div className="hint">7px 이내 접근 시 자동 정렬. 끄면 자유 이동만 적용됩니다.</div></div><button className="action full" disabled={s.busy} onClick={()=>{close(s,dispatch);setEditMode(true);}}>배치 편집 열기 (미저장 변경 취소)</button><div className="divider"/><button className="action full" disabled={s.busy} onClick={()=>{close(s,dispatch);setEditMode(false);}}>배치 편집 종료</button><button className="action full" disabled={s.busy} onClick={()=>syncScreen(dispatch)}>이 화면 기준으로 위치 동기화</button><div className="hint">현재 화면에 보이는 위젯 위치를 다른 화면에도 적용합니다. 화면이 작으면 가장자리에서 제한됩니다. 먼저 외관 설정을 저장해 주세요.</div><button className="action full reset" disabled={s.busy} onClick={()=>s.confirmReset?(resetLayout(),dispatch({type:'tab',tab:'layout'})):dispatch({type:'confirm'})}>{s.confirmReset?'다시 눌러 전체 위치 초기화':'전체 위치 초기화'}</button><button className="action full" disabled={s.busy} onClick={()=>update(freshPreferences(),dispatch)}>모든 외관·바로가기 기본값</button><div className="hint">위치 초기화는 즉시 저장됩니다. 외관 초기화는 아래 저장을 눌러야 적용됩니다. 일정, 할 일, 집중 기록은 삭제하지 않습니다.</div></div>}
 {s.error?<div className="error" role="alert">{s.error}</div>:null}<div className="footer"><button className="action" disabled={s.busy} onClick={()=>close(s,dispatch)}>취소</button><button className="action primary" disabled={s.busy} onClick={()=>save(s,dispatch)}>{s.busy?'저장 중…':'설정 저장'}</button></div></div>:null}</div>;
};
