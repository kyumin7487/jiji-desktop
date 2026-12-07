export const command = '/bin/date +%s';
export const refreshFrequency = 1000;
export const className = `
  top: 28px; right: 110px; width: 320px; color: #fff3e8;
  font-family: -apple-system, BlinkMacSystemFont, sans-serif;
  display: grid; grid-template-columns: 1fr 1fr; gap: 12px;
  .card { height: 150px; box-sizing: border-box; padding: 12px; border-radius: 20px; overflow: hidden; background: linear-gradient(155deg, rgba(24,48,94,.93), rgba(94,81,134,.86)); border: 1px solid rgba(255,255,255,.18); box-shadow: 0 5px 18px #10182c40; }
  .month { font-size: 12px; font-weight: 700; letter-spacing: .3px; margin-bottom: 7px; }
  .days { display:grid; grid-template-columns:repeat(7,1fr); text-align:center; font-size:10px; line-height:16px; }
  .dow { color:#c9cce4; } .today { background:#d68e9b; color:#18243a; border-radius:7px; font-weight:700; }
  .clock { display:flex; flex-direction:column; align-items:center; justify-content:center; background:linear-gradient(145deg,#f7e5c8,#dcb7a8); color:#313346; }
  .time { font-size:12px; font-weight:600; letter-spacing:1px; margin-top:2px; }
`;
export const render = ({output}) => {
  const now = new Date(Number(output) > 0 ? Number(output)*1000 : Date.now());
  const year=now.getFullYear(), month=now.getMonth(), day=now.getDate();
  const offset=new Date(year,month,1).getDay(), count=new Date(year,month+1,0).getDate();
  const days=Array.from({length:42},(_,i)=>i-offset+1);
  const point=(angle,r)=>[55+Math.sin(angle*Math.PI/180)*r,55-Math.cos(angle*Math.PI/180)*r];
  const hand=(angle,r,width,color)=>{const [x,y]=point(angle,r);return <line x1="55" y1="55" x2={x} y2={y} stroke={color} strokeWidth={width} strokeLinecap="round"/>};
  const pad=n=>String(n).padStart(2,'0');
  return <><div className="card"><div className="month">{year}년 {month+1}월</div><div className="days">{['일','월','화','수','목','금','토'].map((d,i)=><span className="dow" key={'w'+i}>{d}</span>)}{days.map((d,i)=><span key={i} className={d===day?'today':''}>{d>0&&d<=count?d:''}</span>)}</div></div><div className="card clock"><svg viewBox="0 0 110 110" width="112" height="112"><circle cx="55" cy="55" r="52" fill="#fff3dc" stroke="#b99c81"/><circle cx="55" cy="55" r="47" fill="none" stroke="#ddc9ac" strokeDasharray="1 4"/>{Array.from({length:12},(_,i)=>i+1).map(n=>{const [x,y]=point(n*30,38);return <text key={n} x={x} y={y+3} fill="#343344" fontSize="10" textAnchor="middle">{n}</text>})}{hand(now.getHours()*30+now.getMinutes()*.5,23,3.5,'#343344')}{hand(now.getMinutes()*6+now.getSeconds()*.1,33,2.5,'#343344')}{hand(now.getSeconds()*6,38,1,'#b45b6c')}<circle cx="55" cy="55" r="3" fill="#b45b6c"/></svg><div className="time">{pad(now.getHours())}:{pad(now.getMinutes())}</div></div></>;
};
