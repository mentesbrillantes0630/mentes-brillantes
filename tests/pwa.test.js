import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';
const path = name=>new URL('../public/'+name,import.meta.url);
const read = name=>readFileSync(path(name),'utf8');
test('PWA retains its installation identity and provides current and legacy icon assets',()=>{
 const m=JSON.parse(read('manifest.webmanifest'));
 assert.deepEqual([m.id,m.start_url,m.scope,m.display],['/','/','/','standalone']);
 for(const icon of m.icons){
   const b=readFileSync(path(icon.src.slice(1)));
   assert.equal(b.toString('hex',0,8),'89504e470d0a1a0a');
   assert.equal(b.readUInt32BE(16)+'x'+b.readUInt32BE(20),icon.sizes);
 }
 assert.ok(m.icons.some(i=>i.purpose==='maskable'));
 assert.match(read('index.html'),/rel="apple-touch-icon" href="\/mb-brain-512.png"/);
 const apple=readFileSync(path('apple-touch-icon.png'));assert.equal(apple.readUInt32BE(16),180);assert.equal(apple.readUInt32BE(20),180);
 for(const [old,current] of Object.entries({'mb-icon-192.png':'mb-brain-192.png','mb-icon-512.png':'mb-brain-512.png','mb-icon-safe-192.png':'mb-brain-192.png','mb-icon-safe-512.png':'mb-brain-maskable-512.png'})){
  assert.deepEqual(readFileSync(path(old)),readFileSync(path(current)));
 }
 assert.match(read('_headers'),/\/manifest\.webmanifest\n  Cache-Control: no-cache/);
});
test('PWA install reloads shell resources and activation deletes only older shell caches',async()=>{
 const listeners={};const deleted=[];let installed,claimed=false;
 vm.runInNewContext(read('sw.js'),{
  self:{location:{origin:'https://example.test'},addEventListener:(name,fn)=>listeners[name]=fn,clients:{claim:()=>{claimed=true}}},
  URL,Request:class{constructor(url,init){this.url=url.pathname;this.cache=init.cache}},
  caches:{open:async()=>({addAll:async assets=>{installed=assets}}),keys:async()=>['mb-shell-v11','mb-shell-v12','mb-shell-v13','mb-shell-v14','firebase-test-cache','personal-offline-data'],delete:async k=>deleted.push(k)}
 });
 const run=async name=>{let task;listeners[name]({waitUntil:p=>task=p});await task};
 await run('install');
 assert.ok(installed.every(r=>r.cache==='reload'&&existsSync(path(r.url==='/'?'index.html':r.url.slice(1)))));
 assert.ok(installed.some(r=>r.url==='/apple-touch-icon.png'));
 await run('activate');
 assert.deepEqual(deleted,['mb-shell-v11','mb-shell-v12','mb-shell-v13','mb-shell-v14']);assert.ok(claimed);
});

test('catalogue detects new versions and assignment changes, not reorderings',()=>{
 const src=read('app.js'), code=src.slice(src.indexOf('function catalogFingerprint('),src.indexOf('function catalogIdle('));
 const fingerprint=vm.runInNewContext(code+';catalogFingerprint');
 const a={id:'unit-2',version:'2.4.1',course:'BBC',number:2,title:'Unit 2',students:['jacobo','jose-pablo']};
 const b={...a,id:'unit-3',number:3};
 assert.equal(fingerprint([a,b]),fingerprint([b,{...a,students:[...a.students].reverse(),local:true}]));
 assert.notEqual(fingerprint([a,b]),fingerprint([{...a,version:'2.4.2'},b]));
 assert.notEqual(fingerprint([a,b]),fingerprint([{...a,students:['jacobo']},b]));
});

test('automatic shell update waits for study, import, synchronization and unsent progress',async()=>{
 const src=read('app.js'), code=src.slice(src.indexOf('function shellIdle('),src.indexOf('async function pollShell('));
 let reloads=0,activations=0,pending=[],resume;
 const ctx=vm.createContext({
  document:{hidden:false,querySelector:()=>null},navigator:{onLine:true},
  startupBusy:false,loginBusy:false,active:null,unitOpening:0,syncing:false,catalogPollBusy:false,unsaved:[],
  $:id=>({disabled:false,value:''}),parentRole:()=>ctx.session?.role==='parent',
  cloud:{trusted:()=>({uid:'student'}),cfg:{projectId:'test'}},session:{role:'student',student:'jacobo'},
  loginSelection:()=>null,writing:Promise.resolve(),rows:async()=>pending,pref:()=>'',applyingUpdate:false,
  updatePending:false,registration:{waiting:{postMessage:m=>{assert.equal(m.type,'MB_ACTIVATE_UPDATE');activations++}}},
  sessionStorage:{setItem:(_,v)=>resume=v},location:{reload:()=>reloads++}
 });
 vm.runInContext(code,ctx);
 for(const [key,value] of [['active',{}],['unitOpening',1],['syncing',true],['unsaved',[{}]],['loginBusy',true]]){
  const previous=ctx[key];ctx[key]=value;await ctx.applyShellUpdate();ctx[key]=previous;
 }
 pending=[{sent:false}];await ctx.applyShellUpdate();pending=[];
 ctx.session.role='parent';await ctx.applyShellUpdate();ctx.session.role='student';
 ctx.navigator.onLine=false;await ctx.applyShellUpdate();ctx.navigator.onLine=true;
 assert.equal(activations,0);assert.equal(reloads,0);
 await ctx.applyShellUpdate();assert.equal(activations,1);assert.equal(reloads,0);
 ctx.updatePending=true;ctx.active={};await ctx.applyShellUpdate();assert.equal(reloads,0);
 ctx.active=null;await ctx.applyShellUpdate();assert.equal(reloads,1);assert.equal(resume,'jacobo');
});

test('service worker stages updates until explicit activation from the app',async()=>{
 let activate=0;const listeners={};
 vm.runInNewContext(read('sw.js'),{self:{addEventListener:(name,fn)=>listeners[name]=fn,skipWaiting:async()=>activate++}});
 const send=async type=>{let task;listeners.message({data:{type},waitUntil:p=>task=p});await task;};
 await send('unrelated');assert.equal(activate,0);
 await send('MB_ACTIVATE_UPDATE');assert.equal(activate,1);
});

test('sync requests made during a cycle are queued instead of discarded', async()=>{
 const src=read('app.js'),code=src.slice(src.indexOf('function syncAll('),src.indexOf('function setReaderMode('));
 const calls=[];let release,ready;const started=new Promise(r=>ready=r);
 const ctx=vm.createContext({cloud:{},navigator:{onLine:true},session:{},syncRequested:false,pullRequested:false,fullRequested:false,syncFlight:null,syncing:false, unsaved:[],stat:()=>{},syncCycle:async(p,f)=>{calls.push([p,f]);if(calls.length===1){ready();await new Promise(r=>release=r)}}});
 vm.runInContext(code,ctx);
 const a=ctx.syncAll(false);await started;
 const b=ctx.syncAll(true,true);assert.equal(a,b);release();assert.equal(await b,true);
 assert.deepEqual(calls,[[false,false],[true,true]]);assert.equal(ctx.syncing,false);
});

test('concurrent sync calls for the same unit serialize and do not overwrite a newer cursor',async()=>{
 const src=read('app.js'),code=src.slice(src.indexOf('const unitSyncFlights='),src.indexOf('async function syncUnit('));
 let count=0,maximum=0,release,ready;const started=new Promise(r=>ready=r);
 const ctx=vm.createContext({cloud:{},navigator:{onLine:true},ep:(s,u)=>s+'|'+u,syncUnit:async()=>{count++;maximum=Math.max(count,maximum);if(!release){ready();await new Promise(r=>release=r)}count--;return 1}});
 vm.runInContext(code,ctx);
 const a=ctx.sync('jacobo','u2');await started;const b=ctx.sync('jacobo','u2');await Promise.resolve();release();await Promise.all([a,b]);assert.equal(maximum,1);
});

test('resume advances to first unfinished guided reading, keeping an already-finished unit navigable',()=>{
 const src=read('engine.js'),code=src.slice(src.indexOf('function resumePage('),src.indexOf('const fmt='));
 const ctx=vm.createContext({guided:true,N:20,L:20,S:()=>({last:2,view:'study'}),unlock:()=>4,availablePage:i=>i<=4});
 vm.runInContext(code,ctx);assert.equal(ctx.resumePage(),4);ctx.unlock=()=>20;ctx.availablePage=()=>true;assert.equal(ctx.resumePage(),2);
});

test('progress confirmation distinguishes local pending, offline and remote waiting',async()=>{
 const src=read('app.js'),code=src.slice(src.indexOf('const confirmedLabel='),src.indexOf('async function syncCycle('));
 let pending=[];const ctx=vm.createContext({rows:async()=>pending,pref:()=>'',unsaved:[],navigator:{onLine:true},remoteWaiting:false});
 vm.runInContext(code,ctx);
 assert.match(await ctx.progressStatus(),/sincronizado en nube/);
 pending=[{sent:false}];assert.match(await ctx.progressStatus(),/pendiente de nube/);
 ctx.navigator.onLine=false;assert.match(await ctx.progressStatus(),/Sin conexión/);
 ctx.navigator.onLine=true;pending=[];ctx.remoteWaiting=true;assert.match(await ctx.progressStatus(),/otro dispositivo/);
});
