import { economy } from './lib/performance.js';
import { publishSignal } from './lib/companion-data.js';
import { run } from 'uebersicht';
import { Movable,makeLayout,layoutCSS } from './lib/layout.jsx';
import { readPreferences } from './lib/preferences.js';
import { normalizeSample,choosePlayer,hasTrack,timeText,progress,coverData,sourceNames,sources } from './lib/music-data.js';
const base='"$HOME/Library/Application Support/Jiji Desktop/widgets/Jiji.widget/lib/';
const query='/usr/bin/osascript -l JavaScript '+base+'music-query.js.txt"';
const cover='/bin/bash '+base+'music-cover.sh"';
let polling=false,acting=false,coverBusy=false,coverKey='',coverRetry=0;
let mode='auto',last='',lastPoll=0,playing=false;
export const refreshFrequency=3000;
export const initialState={sample:null,mode:'auto',last:'',art:null,error:'',controlError:'',busy:false,broken:''};
export const updateState=(e,s)=>{
 switch(e.type){
 case 'sample':{const p=choosePlayer(e.sample,s.mode,s.last);return {...s,sample:e.sample,last:hasTrack(p)?p.source:s.last,error:''};}
 case 'mode':return {...s,mode:e.mode,controlError:''};
 case 'art':return {...s,art:{key:e.key,url:e.url},broken:''};
 case 'broken':return {...s,broken:e.url};
 case 'busy':return {...s,busy:e.value,controlError:''};
 case 'controlError':return {...s,busy:false,controlError:'음악 제어 실패 · 자동화 권한을 확인하세요.'};
 case 'error':return {...s,error:'재생 정보 조회 실패'};
 default:return s;
 }
};
const requestCover=(p,dispatch)=>{
 if(!hasTrack(p)||p.source!=='music'||!(/^[A-Za-z0-9_-]{1,128}$/.test(p.id))||coverBusy)return;
 if(coverKey===p.key&&Date.now()<coverRetry)return;
 coverBusy=true;coverKey=p.key;coverRetry=Date.now()+60000;
 run(cover+" '"+p.id+"'").then(raw=>{const url=coverData(raw);if(url)coverRetry=Infinity;dispatch({type:'art',key:p.key,url});}).catch(()=>{}).finally(()=>{coverBusy=false;});
};
const poll=async(dispatch,force=false)=>{
 if(polling||acting||!readPreferences().widgets.music.visible)return;
 const interval=playing?(economy()?12000:3000):(economy()?30000:15000);
 if(!force&&Date.now()-lastPoll<interval)return;lastPoll=Date.now();
 polling=true;
 try{const sample=normalizeSample(await run(query));playing=sample.players.some(p=>p.status==='playing');publishSignal('music',{active:playing,at:Date.now()});const p=choosePlayer(sample,mode,last);if(hasTrack(p))last=p.source;dispatch({type:'sample',sample});requestCover(p,dispatch);}
 catch(e){publishSignal('music',null);dispatch({type:'error'});}finally{polling=false;}
};
export const command=dispatch=>poll(dispatch);
const control=async(p,action,dispatch)=>{
 if(!hasTrack(p)||acting||!sources.includes(p.source)||!['playpause','next','previous'].includes(action))return;
 acting=true;dispatch({type:'busy',value:true});
 try{await run(query+' control '+p.source+' '+action);dispatch({type:'busy',value:false});}
 catch(e){dispatch({type:'controlError'});}finally{acting=false;}
 await poll(dispatch,true);
};
const setMode=(v,dispatch)=>{mode=v;dispatch({type:'mode',mode:v});poll(dispatch,true);};
const openPlayer=(p,selected)=>run('/usr/bin/open -a '+((p&&p.source==='spotify')||(!p&&selected==='spotify')?'Spotify':'Music')).catch(()=>{});
const layout=makeLayout('music','음악 플레이어');
const Glyph=({kind})=><svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true">{kind==='play'?<path d="M8 4.5v15l12-7.5z"/>:kind==='pause'?<g><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></g>:kind==='previous'?<g><rect x="5" y="5" width="2.5" height="14" rx="1"/><path d="M19 5L8 12l11 7z"/></g>:<g><rect x="17" y="5" width="2.5" height="14" rx="1"/><path d="M5 5l11 7-11 7z"/></g>}</svg>;
export const className=`left:374px;top:max(40px,min(414px,calc(100vh - 235px)));width:322px;font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif;color:#fff1f5;font-size:11px;
 .music-card{position:relative;box-sizing:border-box;overflow:hidden;padding:13px 15px 10px;border-radius:21px;border:1px solid #dbc4df77;background:linear-gradient(145deg,#5a648fee,#80739bed 57%,#a7839eed);box-shadow:0 8px 24px #14234355,inset 0 1px 0 #ffffff35;}.music-head{display:flex;align-items:center;justify-content:space-between;gap:5px;margin-bottom:10px;}.music-kicker{font-size:9px;letter-spacing:1.5px;color:#efe0ef;font-weight:650;}.music-select{font:inherit;font-size:10px;color:#fff1f5;background:#2c3e6b60;border:1px solid #ffffff30;border-radius:7px;padding:4px;max-width:100px;}.music-select option{color:#24233b;background:#efe4f0;}.music-track{display:flex;align-items:center;gap:12px;}.music-art{width:76px;height:76px;border-radius:12px;flex:none;overflow:hidden;background:linear-gradient(145deg,#233957,#b48caa);box-shadow:0 3px 10px #24305270,inset 0 1px 0 #fff4;display:flex;align-items:center;justify-content:center;}.music-art img{width:100%;height:100%;object-fit:cover;}.music-meta{min-width:0;flex:1;}.music-source{color:#f6cfbe;font-size:9px;font-weight:600;margin-bottom:4px;}.music-title{font-size:15px;line-height:1.3;font-weight:700;color:#fff5ef;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}.music-sub{font-size:11px;margin-top:4px;color:#eee5f1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}.music-bar{height:4px;background:#ffffff25;border-radius:10px;margin-top:11px;overflow:hidden;}.music-fill{background:#f4ced0;height:100%;border-radius:10px;transition:width .25s ease;}.music-times{display:flex;justify-content:space-between;font-size:9px;color:#eee1ee;margin-top:4px;font-variant-numeric:tabular-nums;}.music-controls{display:flex;align-items:center;justify-content:center;gap:18px;margin:8px 0 4px;}.music-btn{font:inherit;display:flex;align-items:center;justify-content:center;border:1px solid #ffffff20;color:#fff2f4;background:#ffffff0f;width:30px;height:30px;border-radius:50%;cursor:pointer;padding:0;}.music-btn.main{width:37px;height:37px;background:#f0d1d7;color:#5e4a6c;border-color:#ffffff50;box-shadow:0 2px 7px #28365c40;}.music-btn:hover:not(:disabled){background:#ffffff40;}.music-btn.main:hover:not(:disabled){background:#ffe7e8;}.music-btn:disabled{opacity:.35;cursor:default;}.music-btn:focus-visible,.music-open:focus-visible,.music-select:focus-visible{outline:2px solid #ffe4bc;}.music-foot{display:flex;justify-content:space-between;align-items:center;gap:5px;color:#e9dceb;font-size:9px;}.music-open{background:none;border:0;color:#fff0e8;font:inherit;cursor:pointer;padding:4px 0;}.music-error{font-size:10px;color:#ffe0b9;line-height:1.4;margin-top:5px;} ${layoutCSS}`;
const Fallback=()=> <svg viewBox="0 0 76 76" width="76" height="76"><circle cx="38" cy="38" r="27" fill="#25354f" stroke="#b5a3c0" strokeWidth=".6"/><circle cx="38" cy="38" r="21" fill="none" stroke="#8890b2" strokeWidth=".6"/><circle cx="38" cy="38" r="16" fill="none" stroke="#8890b2" strokeWidth=".6"/><circle cx="38" cy="38" r="8" fill="#dcb1be"/><circle cx="38" cy="38" r="2" fill="#283851"/><path d="M55 11l1.6 4.4L61 17l-4.4 1.6L55 23l-1.6-4.4L49 17l4.4-1.6z" fill="#f8d6ac"/></svg>;
export const render=(s,dispatch)=>{
 const p=choosePlayer(s.sample,s.mode,s.last),active=hasTrack(p),pct=active?progress(p):null;
 const url=active?(p.source==='spotify'?p.artwork:s.art&&s.art.key===p.key?s.art.url:''):'';
 const usable=url&&s.broken!==url;
 const status=s.error?'연결 확인':!s.sample?'연결 중…':active?(p.status==='playing'?'재생 중':'일시정지'):p&&p.status==='error'?'자동화 권한 확인':'재생 대기 중';
 return <Movable layout={layout}><div className="music-card"><div className="music-head"><div className="music-kicker">JIJI · NOW PLAYING</div><select className="music-select" aria-label="음악 앱 선택" value={s.mode} onChange={e=>setMode(e.target.value,dispatch)}><option value="auto">자동 선택</option><option value="music">Apple Music</option><option value="spotify">Spotify</option></select></div><div className="music-track"><div className="music-art">{usable?<img src={url} alt="앨범 커버" referrerPolicy="no-referrer" onError={()=>dispatch({type:'broken',url})}/>:<Fallback/>}</div><div className="music-meta"><div className="music-source">{p?sourceNames[p.source]:'Apple Music · Spotify'} · {status}</div><div className="music-title" title={active?p.title:''}>{active?p.title:'음악과 함께 쉬어가기'}</div><div className="music-sub" title={active?p.artist:''}>{active?p.artist||'아티스트 정보 없음':'음악 앱에서 곡을 재생하세요'}</div>{active&&p.album?<div className="music-sub" title={p.album}>{p.album}</div>:null}</div></div><div className="music-bar" role="progressbar" aria-label="재생 진행" aria-valuenow={pct===null?undefined:Math.round(pct)}><div className="music-fill" style={{width:(pct===null?0:pct)+'%'}}/></div><div className="music-times"><span>{active?timeText(p.position):'—'}</span><span>{active?timeText(p.duration):'—'}</span></div><div className="music-controls">{[['previous','previous','이전곡'],['playpause',active&&p.status==='playing'?'pause':'play','재생 / 일시정지'],['next','next','다음곡']].map(([action,kind,label])=><button key={action} type="button" className={'music-btn '+(action==='playpause'?'main':'')} title={label} aria-label={label} disabled={!active||s.busy||!!s.error} onClick={()=>control(p,action,dispatch)}><Glyph kind={kind}/></button>)}</div><div className="music-foot"><span>{economy()?'12~30초 갱신 · 절전':'3~15초 갱신 · 로컬'}</span><button type="button" className="music-open" onClick={()=>openPlayer(p,s.mode)}>음악 앱 열기 ↗</button></div>{s.error||s.controlError||p&&p.status==='error'?<div className="music-error">{s.controlError||s.error||'시스템 설정 → 개인정보 보호 및 보안 → 자동화 확인'}</div>:null}</div></Movable>;
};
