const CACHE='folio-v1';
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['./','index.html','manifest.json'])));self.skipWaiting();});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  const font=/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if(r.method!=='GET'||(u.origin!==location.origin&&!font)||u.search)return;
  e.respondWith(caches.open(CACHE).then(async c=>{
    try{const res=await fetch(r);if(res.ok||res.type==='opaque')c.put(r,res.clone());return res;}
    catch(err){return (await c.match(r))||(r.mode==='navigate'?c.match('index.html'):Response.error());}
  }));
});
