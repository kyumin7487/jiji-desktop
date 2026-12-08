// Shared, ephemeral signals in the Übersicht desktop page. No external requests.
export const themeEvent='jiji-auto-theme-v040';
const attr=k=>'data-jiji-signal-'+k;
export const publishSignal=(k,value)=>{if(!['weather','focus','music'].includes(k))return;try{if(value===null)document.documentElement.removeAttribute(attr(k));else document.documentElement.setAttribute(attr(k),JSON.stringify(value));}catch(e){}};
export const readSignal=k=>{try{return JSON.parse(document.documentElement.getAttribute(attr(k))||'null');}catch(e){return null;}};
const fresh=(s,now,max)=>s&&Number.isFinite(s.at)&&now>=s.at&&now-s.at<=max;
export const weatherKind=code=>!Number.isInteger(code)?'unknown':([71,73,75,77,85,86].includes(code)?'snow':([51,53,55,56,57,61,63,65,66,67,80,81,82,95,96,99].includes(code)?'rain':([45,48,2,3].includes(code)?'cloud':'clear')));
export const contextAt=(now,signals)=>{
 const d=new Date(now),h=d.getHours(),season=d.getMonth()<2||d.getMonth()===11?'winter':d.getMonth()<5?'spring':d.getMonth()<8?'summer':'autumn';
 const period=h<6||h>=21?'night':h<10?'morning':h<17?'day':'evening';
 const weather=fresh(signals.weather,now,45*60000)?weatherKind(signals.weather.code):'unknown';
 const focus=!!(fresh(signals.focus,now,10000)&&signals.focus.active===true),music=!!(fresh(signals.music,now,15000)&&signals.music.active===true);
 const mood=focus?'focus':music?'music':weather==='rain'?'rain':weather==='snow'?'snow':period==='night'?'sleep':period==='morning'?'morning':'idle';
 const theme=weather==='rain'||weather==='snow'?'ocean':period==='night'?'ocean':period==='evening'?'rose':season==='spring'||season==='summer'?'forest':period==='morning'||season==='autumn'?'paper':'original';
 return {period,season,weather,mood,theme};
};
export const liveContext=(now=Date.now())=>contextAt(now,{weather:readSignal('weather'),focus:readSignal('focus'),music:readSignal('music')});
export const currentTheme=()=>liveContext().theme;
let lastTheme='';
export const notifyTheme=theme=>{if(theme!==lastTheme){lastTheme=theme;try{window.dispatchEvent(new CustomEvent(themeEvent));}catch(e){}}};
