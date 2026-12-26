const CACHE='folio-v8';
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['./','index.html','manifest.json','icon-192.png','icon-512.png','features.js','reader.js','export.js','annotate.js','collab.js','firebase-app-compat.js','firebase-auth-compat.js','firebase-firestore-compat.js','pdf.min.mjs','pdf.worker.min.mjs','mammoth.browser.min.js','jszip.min.js','purify.min.js','marked.js','grammar-worker.js','harper_wasm_bg.wasm'])));self.skipWaiting();});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  const font=/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if(r.method!=='GET'||(u.origin!==location.origin&&!font)||u.search)return;
  if(u.pathname.endsWith('.wasm')){e.respondWith(caches.match(r).then(m=>m||fetch(r)));return;}
  e.respondWith(caches.open(CACHE).then(async c=>{
    try{const res=await fetch(r);if(res.ok||res.type==='opaque')c.put(r,res.clone());return res;}
    catch(err){return (await c.match(r))||(r.mode==='navigate'?c.match('index.html'):Response.error());}
  }));
});
