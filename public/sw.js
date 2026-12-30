const CACHE='mb-shell-v22';
const assets=['/','/index.html','/engine.html','/engine.js','/nordic-flow.css','/shell.css','/app.js','/db.js','/package.js','/progress.js','/backup.js','/cloud.js','/manifest.webmanifest','/mb-brain-192.png','/mb-brain-512.png','/mb-brain-maskable-512.png','/mb-launcher-v3-192.png','/mb-launcher-v3-512.png','/mb-launcher-v3-maskable-512.png','/apple-touch-icon.png','/favicon.ico','/mb-icon-192.png','/mb-icon-512.png','/mb-icon-safe-192.png','/mb-icon-safe-512.png'];
const branding=new Set(assets.filter(path=>path==='/manifest.webmanifest'||/\.(png|ico)$/.test(path)));
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(assets.map(path=>new Request(new URL(path,self.location.origin),{cache:'reload'}))))));
// Activate a staged shell on request from a safe client. Existing study views
// are not reloaded by this worker; each page defers its own refresh.
self.addEventListener('message',e=>{if(e.data?.type==='MB_ACTIVATE_UPDATE')e.waitUntil(self.skipWaiting());});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('mb-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/')||!assets.includes(u.pathname))return;
  e.respondWith((async()=>{
    try{
      const r=await fetch(e.request,branding.has(u.pathname)?{cache:'no-cache'}:undefined);
      if(r.ok){try{const c=await caches.open(CACHE);await c.put(e.request,r.clone());}catch{}}
      return r;
    }catch{
      const c=await caches.open(CACHE);
      return await c.match(e.request,{ignoreSearch:true})||Response.error();
    }
  })());
});


