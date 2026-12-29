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
