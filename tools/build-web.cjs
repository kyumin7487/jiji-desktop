const fs=require('fs'), path=require('path'), ts=require('typescript'), postcss=require('postcss');
const root=path.resolve(__dirname,'..'), source=path.join(root,'Jiji.widget'), dest=path.join(root,'Web');
const files=fs.readdirSync(source).filter(x=>x.endsWith('.jsx')).sort();
const libs=fs.readdirSync(path.join(source,'lib')).filter(x=>/\.jsx?$/.test(x)).map(x=>'lib/'+x);
const code={}; for(const file of [...files,...libs]){const s=fs.readFileSync(path.join(source,file),'utf8');const r=ts.transpileModule(s,{fileName:file,reportDiagnostics:true,compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React}});if(r.diagnostics.some(x=>x.category===ts.DiagnosticCategory.Error))throw Error(file+' '+JSON.stringify(r.diagnostics.map(x=>x.messageText)));code[file]=r.outputText;}
function resolve(from,id){if(id==='uebersicht')return id;return path.posix.normalize(path.posix.join(path.posix.dirname(from),id));}
const cache={};function load(id){if(id==='uebersicht')return {run:()=>Promise.reject(Error('build only'))};if(cache[id])return cache[id].exports;const m={exports:{}};cache[id]=m;new Function('module','exports','require',code[id])(m,m.exports,x=>load(resolve(id,x)));return m.exports;}
let css='html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:transparent;} .widget-host{position:absolute;}';
for(const [i,file] of files.entries()){
 const scope='#widget-'+i, styles=load(file).className;
 const ast=postcss.parse(scope+'{'+styles+'}');const wrapper=ast.first;const decls=postcss.rule({selector:scope});const output=postcss.root();output.append(decls);
 for(const node of [...wrapper.nodes]){
  if(node.type==='decl'||node.type==='comment'){decls.append(node.clone());continue;}
  const clone=node.clone();const prefix=r=>{if(r.parent&&r.parent.type==='atrule'&&/keyframes$/i.test(r.parent.name))return;r.selector=postcss.list.comma(r.selector).map(s=>scope+' '+s).join(',');};
  if(clone.type==='rule')prefix(clone);else if(clone.walkRules)clone.walkRules(prefix);output.append(clone);
 }
 css+='\n'+output.toString();
}
let js='(function(){"use strict";const modules={\n'+Object.entries(code).map(([id,s])=>JSON.stringify(id)+':function(module,exports,require){\n'+s+'\n}').join(',\n')+'\n};\n';
js+=`const cache={};function run(command){const bridge=window.webkit&&window.webkit.messageHandlers&&window.webkit.messageHandlers.jijiRun;if(!bridge)return Promise.reject(Error('native bridge unavailable'));return bridge.postMessage(command);}
function load(id){if(id==='uebersicht')return {run};if(cache[id])return cache[id].exports;const m={exports:{}};cache[id]=m;modules[id](m,m.exports,p=>{if(p==='uebersicht')return load(p);const out=id.split('/').slice(0,-1);for(const a of p.split('/')){if(a==='..')out.pop();else if(a!=='.')out.push(a);}return load(out.join('/'));});return m.exports;}
const files=${JSON.stringify(files)}; const settings=files.indexOf('08-settings.jsx'); const jobs=[];
function mount(file,i){const m=load(file),el=document.createElement('div');el.id='widget-'+i;el.className='widget-host';document.body.appendChild(el);let state=m.initialState||{}, busy=false;const paint=()=>{try{ReactDOM.render(m.render(state,dispatch),el);}catch(e){console.error(file,e);el.textContent='위젯 오류: '+file;}};function dispatch(e){try{state=m.updateState?m.updateState(e,state):{...state,...e};paint();}catch(err){console.error(file,err);}};paint();const tick=()=>{if(busy)return;busy=true;Promise.resolve().then(()=>typeof m.command==='function'?m.command(dispatch):typeof m.command==='string'?run(m.command).then(output=>dispatch({output})):null).catch(e=>console.error(file,e)).finally(()=>busy=false);};jobs.push(tick);tick();if(Number.isFinite(m.refreshFrequency)&&m.refreshFrequency>0)setInterval(tick,m.refreshFrequency);}
// Preferences must mount before other cards. All share one DOM and one module registry.
mount(files[settings],settings);files.forEach((f,i)=>{if(i!==settings)mount(f,i);});window.jijiRefresh=()=>jobs.forEach(f=>f());\n})();`;
fs.writeFileSync(path.join(dest,'widgets.css'),css);fs.writeFileSync(path.join(dest,'widgets.js'),js);console.log('Compiled',files.length,'widget modules');
