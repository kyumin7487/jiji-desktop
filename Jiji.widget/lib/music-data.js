export const sources=['music','spotify'];
export const sourceNames={music:'Apple Music',spotify:'Spotify'};
const text=v=>typeof v==='string'?v.slice(0,1000):'';
const number=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0?v:null;
const artURL=v=>{try{const u=new URL(v);return u.protocol==='https:'&&['i.scdn.co','mosaic.scdn.co','image-cdn-ak.spotifycdn.com','image-cdn-fa.spotifycdn.com'].includes(u.hostname)?u.href:'';}catch(e){return '';}};
export const normalizeSample=raw=>{
 const x=typeof raw==='string'?JSON.parse(raw):raw;
 if(!x||!Array.isArray(x.players)||!Number.isFinite(x.at))throw Error('Invalid music response');
 const players=sources.map(source=>{
  const p=x.players.find(p=>p&&p.source===source)||{};
  const status=['closed','idle','playing','paused','error'].includes(p.status)?p.status:'error';
  const title=text(p.title),id=text(p.id),artist=text(p.artist),album=text(p.album);
  return {source,status,title,id,artist,album,duration:number(p.duration),position:number(p.position),artwork:source==='spotify'?artURL(p.artwork):'',key:JSON.stringify([source,id,title,artist,album]),code:number(p.code)??(typeof p.code==='number'?p.code:0)};
 });return {at:x.at,players};
};
export const hasTrack=p=>!!p&&['playing','paused'].includes(p.status)&&!!p.title;
export const choosePlayer=(sample,mode='auto',last='')=>{
 if(!sample)return null;
 const a=sample.players;
 if(sources.includes(mode))return a.find(p=>p.source===mode)||null;
 for(const status of ['playing','paused']){const found=a.filter(p=>p.status===status&&hasTrack(p));if(found.length)return found.find(p=>p.source===last)||found[0];}
 return a.find(p=>p.status==='idle')||a.find(p=>p.status==='error')||null;
};
export const timeText=n=>n===null||!Number.isFinite(n)?'—':Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');
export const progress=(p)=>p&&p.position!==null&&p.duration!==null&&p.duration>0?Math.min(100,Math.max(0,p.position/p.duration*100)):null;
export const coverData=v=>{const t=String(v||'').trim();return t.length<=140000&&/^\/9j\/[A-Za-z0-9+/=]+$/.test(t)?'data:image/jpeg;base64,'+t:'';};
