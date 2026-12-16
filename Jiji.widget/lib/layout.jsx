import { run } from 'uebersicht';
import { currentTheme, themeEvent } from './companion-data.js';
import { readPreferences, preferencesEvent, filters } from './preferences.js';

// Only the layout module writes layout-*.json; tasks and weather stay untouched.
const dir='"$HOME/Library/Application Support/Jiji Desktop/Jiji-data"';
const ids=['calendar','clock','today','weather','shortcuts','next','dday','focus','system','music','companion'];
const modeEvent='jiji-layout-mode-v023';
const resetEvent='jiji-layout-reset-v023';
const mode=()=>document.documentElement.getAttribute('data-jiji-layout-edit')==='1';
export const setEditMode=enabled=>{
 document.documentElement.setAttribute('data-jiji-layout-edit',enabled?'1':'0');
 window.dispatchEvent(new CustomEvent(modeEvent));
};
export const resetLayout=()=>{
 window.dispatchEvent(new CustomEvent(resetEvent));
};
const SYNC_EVENT='jiji-layout-sync-screen-v081';
export const syncLayout=()=>{const waits=[];window.dispatchEvent(new CustomEvent(SYNC_EVENT,{detail:waits}));return Promise.all(waits).then(()=>waits.length);};
const valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Math.abs(p.x)<=50000&&Math.abs(p.y)<=50000;
const limit=(value,min,max)=>Math.max(min,Math.min(Math.max(min,max),value));
export const clampPosition=(p,base,vw,vh)=>({
 x:Math.round(limit(p.x,8-base.left,vw-8-base.width-base.left)),
 y:Math.round(limit(p.y,8-base.top,vh-8-base.height-base.top))
});
// Smart alignment uses viewport CSS pixels, matching getBoundingClientRect.
export const SNAP_DISTANCE=7;
const GUIDE_ID='jiji-smart-guides-v024';
const anchors=(r,axis)=>axis==='x'?[r.left,r.left+r.width/2,r.left+r.width]:[r.top,r.top+r.height/2,r.top+r.height];
export const normalizePosition=p=>valid(p)?{x:p.x,y:p.y,...(p.space==='screen'?{space:'screen'}:{})}:null;
export const screenPosition=(base,offset)=>({x:Math.round(base.left+offset.x),y:Math.round(base.top+offset.y),space:'screen'});
export const positionOffset=(p,base)=>p.space==='screen'?{x:p.x-base.left,y:p.y-base.top}:{x:p.x,y:p.y};
const rectAt=(base,p)=>({left:base.left+p.x,top:base.top+p.y,width:base.width,height:base.height});
const axisTargets=(others,axis,vw,vh)=>{
 const extent=axis==='x'?vw:vh;
 return others.flatMap(r=>anchors(r,axis).map((value,index)=>({value,index,rect:r})))
  .concat([{value:8,index:0,screen:true},{value:extent/2,index:1,screen:true},{value:extent-8,index:2,screen:true}]);
};
const axisMatches=(r,targets,axis)=>anchors(r,axis).flatMap((value,index)=>targets
 .filter(t=>!t.screen||t.index===index)
 .map(t=>({delta:t.value-value,index,target:t})));
export const smartPosition=(raw,base,others,vw,vh)=>{
 const p=clampPosition(raw,base,vw,vh),start=rectAt(base,p);
 const targets={x:axisTargets(others,'x',vw,vh),y:axisTargets(others,'y',vw,vh)};
 const snapped={...p};
 for(const axis of ['x','y']){
  const candidates=axisMatches(start,targets[axis],axis).filter(m=>{
   if(Math.abs(m.delta)>SNAP_DISTANCE)return false;
   const trial={...p,[axis]:p[axis]+m.delta};
   return Math.abs(clampPosition(trial,base,vw,vh)[axis]-trial[axis])<=.51;
  }).sort((a,b)=>Math.abs(a.delta)-Math.abs(b.delta)||Number(a.target.screen)-Number(b.target.screen)||Number(a.index!==a.target.index)-Number(b.index!==b.target.index));
  if(candidates.length)snapped[axis]+=candidates[0].delta;
 }
 const position=clampPosition(snapped,base,vw,vh),r=rectAt(base,position),guides=[];
 for(const axis of ['x','y']){
  const cross=axis==='x'?'top':'left',size=axis==='x'?'height':'width',extent=axis==='x'?vh:vw;
  for(const m of axisMatches(r,targets[axis],axis)){
   if(Math.abs(m.delta)>.51)continue;
   const t=m.target;
   const from=t.screen?0:Math.max(0,Math.min(r[cross],t.rect[cross])-8);
   const to=t.screen?extent:Math.min(extent,Math.max(r[cross]+r[size],t.rect[cross]+t.rect[size])+8);
   const existing=guides.find(g=>g.axis===axis&&Math.abs(g.value-t.value)<.51);
   if(existing){existing.from=Math.min(existing.from,from);existing.to=Math.max(existing.to,to);}
   else guides.push({axis,value:t.value,from,to});
  }
 }
 return {position,guides};
};
const peerRects=node=>Array.from(document.querySelectorAll('.jiji-movable')).filter(n=>n!==node&&n.getClientRects().length>0&&n.style.visibility!=='hidden').map(n=>n.getBoundingClientRect()).filter(r=>r.width>0&&r.height>0);
const clearGuides=()=>{const overlay=document.getElementById(GUIDE_ID);if(overlay)overlay.remove();};
const showGuides=guides=>{
 if(!guides.length){clearGuides();return;}
 let overlay=document.getElementById(GUIDE_ID);
 if(!overlay){
  overlay=document.createElement('div');overlay.id=GUIDE_ID;overlay.setAttribute('aria-hidden','true');
  overlay.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:2147483647;overflow:hidden;';
  document.body.appendChild(overlay);
 }
 // Keep the overlay outside transformed cards; it never intercepts clicks.
 while(overlay.firstChild)overlay.removeChild(overlay.firstChild);
 guides.forEach(g=>{
  const line=document.createElement('div');
  line.style.cssText='position:absolute;pointer-events:none;background:#ff82c8;box-shadow:0 0 0 0.5px #462747,0 0 4px #ff82c880;';
  if(g.axis==='x')Object.assign(line.style,{left:g.value+'px',top:g.from+'px',width:'1px',height:Math.max(1,g.to-g.from)+'px'});
  else Object.assign(line.style,{top:g.value+'px',left:g.from+'px',height:'1px',width:Math.max(1,g.to-g.from)+'px'});
  overlay.appendChild(line);
 });
};
const fileFor=id=>dir+'/layout-'+id+'.json';
const quote=s=>"'"+String(s).replace(/'/g,"'\"'\"'")+"'";
const load=id=>run('/bin/cat '+fileFor(id)+' 2>/dev/null || /bin/echo null').then(raw=>{
 try{const p=JSON.parse(raw);return normalizePosition(p);}catch(e){return null;}
});
const persist=(id,p)=>{
 const dest=fileFor(id);
 return run('/bin/mkdir -p '+dir+' && tmp=$(/usr/bin/mktemp '+dir+'/.layout-'+id+'.XXXXXX) && ( /usr/bin/printf %s '+quote(JSON.stringify(p))+' > "$tmp" && /bin/mv -f "$tmp" '+dest+' || { /bin/rm -f "$tmp"; exit 1; } )');
};

// One batch read per screen. Different widget bundles share this window registry.
const subscribePositions=(id,subscriber)=>{
 const key='__jijiLayoutSync081';
 if(!window[key]){
  const state={subs:new Map(),busy:false,timer:null};
  const tick=()=>{
   if(state.busy||!state.subs.size)return;
   state.busy=true;
   const current=Array.from(state.subs.entries()).map(([k,sub])=>[k,sub,sub.ticket()]);
   const command=current.map(([k])=>'/bin/cat '+fileFor(k)+' 2>/dev/null || /usr/bin/printf null; /usr/bin/printf "\\n"').join('; ');
   Promise.resolve().then(()=>run(command)).then(raw=>{
    const rows=String(raw).trim().split('\n');if(rows.length!==current.length)return;
    current.forEach(([k,sub,t],i)=>{if(state.subs.get(k)!==sub)return;try{const p=normalizePosition(JSON.parse(rows[i]));if(p)sub.receive(p,t);}catch(e){}});
   }).catch(()=>{}).finally(()=>{state.busy=false;});
  };
  state.timer=window.setInterval(tick,2500);window[key]=state;
 }
 const state=window[key];state.subs.set(id,subscriber);
 return ()=>{if(state.subs.get(id)===subscriber)state.subs.delete(id);if(!state.subs.size){window.clearInterval(state.timer);if(window[key]===state)delete window[key];}};
};

// Stable ref per card: no dependency on React hooks or render-time DOM changes.
export const makeLayout=(id,label)=>{
 if(ids.indexOf(id)<0)throw Error('Invalid layout id');
 let cleanup=null;
 const ref=node=>{
  if(cleanup){cleanup();cleanup=null;}
  if(!node)return;
  const layer=node.querySelector('.jiji-edit-layer');
  if(!layer)return;
  const status=layer.querySelector('.jiji-layout-status');
  const root=node.parentElement.classList.contains('jiji-clock-grid')?node.parentElement.parentElement:node.parentElement;
  let prefs=readPreferences(),scale=prefs.widgets[id].scale/100;
  const content=node.querySelector('.jiji-content');
  node.style.transformOrigin='top left';
  let desired={x:0,y:0},shown={x:0,y:0},hasSaved=false,alive=true,version=0,drag=null,queue=Promise.resolve(),error=false,pending=0;
  const normalStatus=()=>{status.textContent=error?'저장 실패 · 다시 이동해 주세요':label+' · 드래그';};
  const baseRect=()=>{const r=node.getBoundingClientRect();return {left:r.left-shown.x,top:r.top-shown.y,width:r.width,height:r.height};};
  const apply=()=>{
   // Measure the scaled rectangle with the previous translation before clamping.
   const transform=()=>{node.style.transform='translate('+shown.x+'px,'+shown.y+'px) scale('+scale+')';};
   transform();
   shown=hasSaved||scale!==1?clampPosition(positionOffset(desired,baseRect()),baseRect(),window.innerWidth,window.innerHeight):{x:0,y:0};
   transform();
  };
  const save=()=>{
   const snapshot={...desired};const ticket=++version;pending++;
   error=false;status.textContent='위치 저장 중…';
   queue=queue.catch(()=>{}).then(()=>persist(id,snapshot)).then(()=>{
    if(alive&&ticket===version){error=false;normalStatus();}
   }).catch(()=>{if(alive&&ticket===version){error=true;normalStatus();}}).finally(()=>{pending--;});
   return queue;
  };
  const finish=()=>{
   if(!drag)return;
   const active=drag;drag=null;clearGuides();
   node.classList.remove('jiji-dragging');
   if(root)root.style.zIndex=active.z;
   if(layer.hasPointerCapture&&layer.hasPointerCapture(active.id))try{layer.releasePointerCapture(active.id);}catch(e){}
   if(active.moved)save();else normalStatus();
  };
  const editChanged=()=>{
   if(!mode()){finish();clearGuides();}
   node.classList.toggle('jiji-editing',mode());
   normalStatus();
  };
  const applyTheme=()=>{if(content){const t=prefs.widgets[id].theme;content.style.filter=filters[t==='auto'?currentTheme():t]||'none';}};
  const preferencesChanged=()=>{
   finish();prefs=readPreferences();const pref=prefs.widgets[id];scale=pref.scale/100;
   node.style.visibility=pref.visible?'':'hidden';node.style.pointerEvents=pref.visible?'':'none';
   node.setAttribute('aria-hidden',pref.visible?'false':'true');
   if(content){content.style.opacity=String(pref.opacity/100);applyTheme();}
   apply();
  };
  const reset=()=>{finish();++version;desired={x:0,y:0};hasSaved=false;apply();save();};
  const flushPreset=e=>{finish();if(Array.isArray(e.detail))e.detail.push(queue.then(()=>{if(error)throw Error('위치 저장 실패 · 다시 이동해 주세요');}));};
  const accept=p=>{desired=normalizePosition(p);hasSaved=desired.space==='screen'||desired.x!==0||desired.y!==0;apply();};
  const applyPreset=e=>{const p=e.detail&&e.detail[id];if(!valid(p))return;finish();++version;accept(p);normalStatus();};
  const down=e=>{
   if(!mode()||e.button!==0||drag||e.target.closest('button'))return;
   e.preventDefault();e.stopPropagation();clearGuides();
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:shown.x,startY:shown.y,moved:false,z:root?root.style.zIndex:''};
   node.classList.add('jiji-dragging');if(root)root.style.zIndex='1000';
   if(layer.setPointerCapture)try{layer.setPointerCapture(e.pointerId);}catch(err){}
  };
  const move=e=>{
   if(!drag||e.pointerId!==drag.id)return;
   if(e.buttons===0){finish();return;}
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   if(!drag.moved&&Math.abs(dx)+Math.abs(dy)<3)return;
   if(!drag.moved){++version;drag.moved=true;}
   e.preventDefault();
   const raw={x:drag.startX+dx,y:drag.startY+dy};
   const result=prefs.snap?smartPosition(raw,baseRect(),peerRects(node),window.innerWidth,window.innerHeight):{position:clampPosition(raw,baseRect(),window.innerWidth,window.innerHeight),guides:[]};
   desired=screenPosition(baseRect(),result.position);hasSaved=true;apply();showGuides(result.guides);
   // Store the actual top-left position, not the offset from a screen-dependent CSS anchor.
   desired=screenPosition(baseRect(),shown);
  };
  const up=e=>{if(drag&&e.pointerId===drag.id)finish();};
  const resize=()=>{if(drag)finish();apply();};
  const blur=()=>finish();
  const key=e=>{if(e.key==='Escape'&&mode())setEditMode(false);};
  layer.addEventListener('pointerdown',down);
  layer.addEventListener('lostpointercapture',up);
  window.addEventListener('pointermove',move,true);
  window.addEventListener('pointerup',up,true);
  window.addEventListener('pointercancel',up,true);
  window.addEventListener('blur',blur);
  window.addEventListener('resize',resize);
  window.addEventListener('keydown',key);
  window.addEventListener(modeEvent,editChanged);
  window.addEventListener(resetEvent,reset);
  window.addEventListener(preferencesEvent,preferencesChanged);
  window.addEventListener(themeEvent,applyTheme);
  window.addEventListener('jiji-layout-flush-v060',flushPreset);
  window.addEventListener('jiji-layout-preset-v060',applyPreset);
  editChanged();preferencesChanged();
  const ticket=version;
  const initial=load(id).then(p=>{if(alive&&ticket===version&&!drag&&p)accept(p);}).catch(()=>{});
  const captureScreen=e=>{if(!Array.isArray(e.detail)||!prefs.widgets[id].visible)return; e.detail.push(initial.then(()=>{if(!alive)return;finish();desired=screenPosition(baseRect(),shown);hasSaved=true;apply();return save();}).then(()=>{if(error)throw Error(label+' 위치 저장 실패');}));};
  window.addEventListener(SYNC_EVENT,captureScreen);
  const unsubscribe=subscribePositions(id,{ticket:()=>pending||drag?-1:version,receive:(p,t)=>{if(!alive||t<0||version!==t||pending||drag||error)return;if(p.x===desired.x&&p.y===desired.y&&p.space===desired.space)return;++version;accept(p);}});
  cleanup=()=>{
   finish();alive=false;unsubscribe();window.removeEventListener(SYNC_EVENT,captureScreen);
   layer.removeEventListener('pointerdown',down);
   layer.removeEventListener('lostpointercapture',up);
   window.removeEventListener('pointermove',move,true);
   window.removeEventListener('pointerup',up,true);
   window.removeEventListener('pointercancel',up,true);
   window.removeEventListener('blur',blur);
   window.removeEventListener('resize',resize);
   window.removeEventListener('keydown',key);
   window.removeEventListener(modeEvent,editChanged);
   window.removeEventListener(resetEvent,reset);
   window.removeEventListener(preferencesEvent,preferencesChanged);
   window.removeEventListener(themeEvent,applyTheme);
   window.removeEventListener('jiji-layout-flush-v060',flushPreset);
   window.removeEventListener('jiji-layout-preset-v060',applyPreset);
  };
  // Only this instance receives an individual reset.
  node.jijiReset=reset;
 };
 return {id,label,ref};
};

export const Movable=({layout,children})=><div className="jiji-movable" ref={layout.ref}><div className="jiji-content">{children}</div><div className="jiji-edit-layer"><div className="jiji-layout-status">{layout.label} · 드래그</div><div className="jiji-layout-actions"><button type="button" className="jiji-layout-action" onClick={e=>{const n=e.currentTarget.closest('.jiji-movable');if(n&&n.jijiReset)n.jijiReset();}}>초기화</button><button type="button" className="jiji-layout-action jiji-done" onClick={()=>setEditMode(false)}>완료</button></div>{layout.id==='shortcuts'?<button type="button" className="jiji-layout-action jiji-reset-all" onClick={resetLayout}>전체 위치 초기화</button>:null}</div></div>;

export const layoutCSS=`
 .jiji-movable{position:relative;min-width:0;overflow:visible;}
 .jiji-content{position:relative;}
 .jiji-movable[aria-hidden="true"] *{animation-play-state:paused!important;}
 .jiji-edit-layer{display:none;position:absolute;inset:0;box-sizing:border-box;z-index:50;border:1.5px dashed #e1eaff;border-radius:21px;background:rgba(25,43,77,.44);color:#fff;align-items:center;justify-content:center;flex-direction:column;gap:8px;cursor:grab;user-select:none;-webkit-user-select:none;touch-action:none;text-shadow:0 1px 3px #12233d;}
 .jiji-movable.jiji-editing>.jiji-edit-layer{display:flex;}
 .jiji-movable.jiji-dragging{z-index:100;}
 .jiji-movable.jiji-dragging>.jiji-edit-layer{cursor:grabbing;background:rgba(25,43,77,.30);border-style:solid;}
 .jiji-layout-status{font-size:11px;font-weight:650;padding:5px 8px;background:#24395dcc;border-radius:7px;pointer-events:none;text-align:center;}
 .jiji-layout-actions{display:flex;gap:5px;}
 .jiji-edit-layer .jiji-layout-action,.jiji-edit-trigger{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex-direction:row;width:auto;height:auto;min-height:22px;min-width:0;padding:4px 7px;margin:0;border:1px solid #ffffff50;border-radius:7px;background:#ffffff26;color:#fff;font-size:10px;font-weight:600;line-height:1.2;box-shadow:none;text-shadow:none;transform:none;cursor:pointer;}
 .jiji-edit-layer .jiji-done{background:#e0b0c0;color:#50384a;border-color:#f4dce7;}
 .jiji-edit-layer .jiji-layout-action:hover,.jiji-edit-trigger:hover{background:#ffffff65;transform:none;}
 .jiji-edit-layer .jiji-reset-all{font-size:9px;}
 .jiji-shortcut-title{display:flex;align-items:center;justify-content:space-between;}
 .jiji-shortcut-title .jiji-edit-trigger{color:#624355;background:#f8d6df88;border-color:#ffffff45;padding:3px 7px;min-height:20px;}
`;
