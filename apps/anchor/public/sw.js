const BASE=new URL(self.registration.scope).pathname;
const CACHE='worthkind-anchor-shell-v2-'+BASE;
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll([BASE,BASE+'manifest.webmanifest',BASE+'app-icon.svg'])).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{event.waitUntil(self.clients.claim())});
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==self.location.origin||!url.pathname.startsWith(BASE)||url.pathname.includes('/voice-packs/'))return;
 if(request.mode==='navigate'){
  event.respondWith(fetch(request).catch(()=>caches.match(BASE)));
  return;
 }
 if(/\.(js|css|svg|woff2?|ttf)$/.test(url.pathname)){
  event.respondWith(caches.match(request).then(hit=>hit||fetch(request).then(response=>{
   if(response.ok){const copy=response.clone();void caches.open(CACHE).then(cache=>cache.put(request,copy))}
   return response;
  })));
 }
});
