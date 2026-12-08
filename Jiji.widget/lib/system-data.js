const number=s=>typeof s==='string'&&/^\d+(?:\.\d+)?$/.test(s)&&Number.isFinite(Number(s))?Number(s):null;
const pct=n=>n!==null&&n>=0&&n<=100?n:null;
export const parseSample=raw=>{
 const d={},interfaces=[];
 for(const line of String(raw).split(/\r?\n/)){
  const [key,a,b,c]=line.split('\t');
  if(key==='iface'&&['wifi','lan'].includes(a)&&/^[a-zA-Z0-9]+$/.test(b)&&['active','inactive','unknown'].includes(c))interfaces.push({kind:a,dev:b,status:c});
  else if(key)d[key]=a;
 }
 const total=number(d.memTotal),used=number(d.memUsed),diskUsed=number(d.diskUsed),diskFree=number(d.diskFree);
 const mem=total>0&&used!==null?Math.min(100,used/total*100):null;
 const disk=diskUsed!==null&&diskFree!==null&&diskUsed+diskFree>0?diskUsed/(diskUsed+diskFree)*100:null;
 return {cpu:pct(number(d.cpu)),gpu:pct(number(d.gpu)),battery:pct(number(d.battery)),power:['ac','battery','charging'].includes(d.power)?d.power:'unknown',mem,memTotal:total,memUsed:used,disk,diskFree,model:(d.model||'').slice(0,70),route:/^[a-zA-Z0-9]+$/.test(d.route||'')?d.route:'',interfaces,rx:number(d.rx),tx:number(d.tx),at:number(d.at)};
};
export const rates=(prev,next)=>{
 const none={down:null,up:null};
 if(!prev||!next.route||prev.route!==next.route||[prev.at,next.at,prev.rx,next.rx,prev.tx,next.tx].some(n=>n===null))return none;
 const dt=next.at-prev.at;if(dt<=0||dt>40||next.rx<prev.rx||next.tx<prev.tx)return none;
 return {down:(next.rx-prev.rx)*8/dt/1e6,up:(next.tx-prev.tx)*8/dt/1e6};
};
export const netKind=(s,kind)=>{const p=s.interfaces.filter(x=>x.kind===kind);return p.some(x=>x.status==='active')?'연결':p.length&&p.every(x=>x.status==='inactive')?'미연결':p.length?'확인 불가':'장치 없음';};
export const rateText=n=>n===null?'—':n<1?(n*1000).toFixed(0)+' Kbps':n.toFixed(1)+' Mbps';
export const gb=n=>n===null?'—':(n/1073741824).toFixed(1)+' GiB';
export const percent=n=>n===null?'—':Math.round(n)+'%';
