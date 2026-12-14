import { economy,helper } from './lib/performance.js';
import { run } from 'uebersicht';
import { Movable,makeLayout,layoutCSS } from './lib/layout.jsx';
import { readPreferences } from './lib/preferences.js';
import { parseSample,rates,netKind,rateText,gb,percent } from './lib/system-data.js';
export const refreshFrequency=8000;
let busy=false,lastAt=0;
export const initialState={sample:null,rate:{down:null,up:null},error:false};
export const updateState=(e,s)=>e.type==='sample'?(s.sample&&s.sample.at===e.sample.at&&!s.error?s:{sample:e.sample,rate:rates(s.error?null:s.sample,e.sample),error:false}):e.type==='error'?{...s,error:true}:s;
export const command=dispatch=>{
 if(busy||!readPreferences().widgets.system.visible)return;
 if(economy()&&Date.now()-lastAt<23000)return;lastAt=Date.now();
 busy=true;
 return run(helper+' system '+(economy()?'20':'6')).then(raw=>{const s=parseSample(raw);if(s.at===null)throw Error('missing sample');dispatch({type:'sample',sample:s});}).catch(()=>dispatch({type:'error'})).finally(()=>{busy=false;});
};
export const className=`top:max(40px,min(414px,calc(100vh - 300px)));left:32px;width:322px;color:#e9edf5;font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif;font-size:11px;
 .system-glass{box-sizing:border-box;position:relative;overflow:hidden;border-radius:21px;border:1px solid #b9d1e44d;padding:13px 15px 11px;background:linear-gradient(145deg,#354f68ed,#2a4059ed 58%,#45455fed);box-shadow:0 8px 24px #11234355,inset 0 1px 0 #ffffff25;}
 .sys-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:11px;gap:6px;}.sys-label{color:#b6c8dc;font-size:9px;letter-spacing:1.4px;font-weight:600;}.sys-model{font-size:14px;font-weight:700;color:#f5ece5;margin-top:3px;}.sys-button{border:1px solid #d4e1f52a;color:#dfe8f6;background:#ffffff12;border-radius:8px;font:inherit;padding:5px 7px;cursor:pointer;white-space:nowrap;}.sys-button:hover{background:#ffffff30;}.sys-button:focus-visible{outline:2px solid #e9b7c7;}.sys-metric{display:grid;grid-template-columns:45px 1fr 102px;gap:8px;align-items:center;margin:7px 0;}.sys-name{font-size:10px;color:#d8e2ef;}.sys-track{height:6px;background:#d7e6ff20;border-radius:10px;overflow:hidden;}.sys-fill{height:100%;border-radius:10px;transition:width .4s ease;}.sys-value{text-align:right;font-variant-numeric:tabular-nums;font-size:10px;white-space:nowrap;color:#e7edf8;}.sys-net{border-top:1px solid #d7e6ff23;margin-top:11px;padding-top:9px;}.sys-net-top{display:flex;justify-content:space-between;align-items:center;gap:4px;}.sys-ports{display:flex;gap:5px;margin:7px 0;}.sys-port{background:#ffffff0c;border:1px solid #ffffff16;border-radius:6px;padding:4px 5px;flex:1;font-size:9px;white-space:nowrap;}.sys-port.active{color:#bfdfc6;}.sys-port.off{color:#c5cbd8;}.sys-rates{display:grid;grid-template-columns:1fr 1fr;gap:5px;font-variant-numeric:tabular-nums;}.sys-rate{background:#172b434d;border-radius:8px;padding:7px 8px;white-space:nowrap;color:#e8edf8;font-size:11px;}.sys-rate span{color:#a9c5df;font-size:9px;margin-right:4px;}.sys-foot{font-size:9px;color:#b8c5d7;display:flex;justify-content:space-between;margin-top:8px;gap:5px;}.sys-stale{color:#ffd2af;}
 ${layoutCSS}`;
const layout=makeLayout('system','시스템 모니터');
const Metric=({name,n,color,detail})=><div className="sys-metric"><div className="sys-name">{name}</div><div className="sys-track"><div className="sys-fill" style={{width:(n===null?0:Math.max(0,Math.min(100,n)))+'%',background:color}}/></div><div className="sys-value">{detail||percent(n)}</div></div>;
const Port=({name,status})=><div className={'sys-port '+(status==='연결'?'active':'off')}>{status==='연결'?'●':'○'} {name} · {status}</div>;
const powerText={charging:'충전 중',ac:'전원 연결',battery:'배터리 사용',unknown:''};
const openMonitor=()=>run('/usr/bin/open -a "Activity Monitor"').catch(()=>{});
export const render=(state)=>{
 const s=state.sample||parseSample(''),r=state.rate||{down:null,up:null};
 const primary=s.interfaces.find(x=>x.dev===s.route),routeName=primary?(primary.kind==='wifi'?'Wi-Fi':'유선 LAN')+' · '+s.route:s.route?(/^utun/.test(s.route)?'터널 · ':'')+s.route:'경로 없음';
 const memDetail=s.mem===null?'—':percent(s.mem)+' · '+gb(s.memUsed);
 const diskDetail=s.disk===null?'—':percent(s.disk)+' · '+gb(s.diskFree)+' 여유';
 return <Movable layout={layout}><div className="system-glass"><div className="sys-head"><div><div className="sys-label">JIJI · SYSTEM MONITOR</div><div className="sys-model">{s.model||'Mac 시스템'}</div></div><button className="sys-button" onClick={openMonitor} title="활성 상태 보기 열기">활성 상태 ↗</button></div>
 <Metric name="CPU" n={s.cpu} color="#a9c5e0"/><Metric name="GPU" n={s.gpu} color="#c0b0e0" detail={s.gpu===null?'측정 불가':percent(s.gpu)}/><Metric name="메모리" n={s.mem} color="#c4b6e0" detail={memDetail}/><Metric name="배터리" n={s.battery} color="#b6d8b9" detail={s.battery===null?'—':percent(s.battery)+(powerText[s.power]?' · '+powerText[s.power]:'')}/><Metric name="저장공간" n={s.disk} color="#debba9" detail={diskDetail}/>
 <div className="sys-net"><div className="sys-net-top"><b>네트워크</b><span title="기본 경로 · 인터넷 접속 성공 여부와는 다름">{state.sample?routeName:'확인 중…'}</span></div><div className="sys-ports"><Port name="Wi-Fi" status={state.sample?netKind(s,'wifi'):'확인 중'}/><Port name="LAN" status={state.sample?netKind(s,'lan'):'확인 중'}/></div><div className="sys-rates"><div className="sys-rate"><span>↓ 수신</span>{rateText(r.down)}</div><div className="sys-rate"><span>↑ 송신</span>{rateText(r.up)}</div></div></div>
 <div className="sys-foot"><span title="메모리는 근사치, 저장공간은 데이터 볼륨 사용량">{economy()?'24초 갱신 · 절전':'8초 갱신 · 로컬 측정'}</span><span className={state.error?'sys-stale':''}>{state.error?'측정 실패 · 이전 값':!state.sample?'측정 중…':s.at?new Date(s.at*1000).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit',second:'2-digit'}):'—'}</span></div></div></Movable>;
};
