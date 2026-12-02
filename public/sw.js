const CACHE='cricbuddy-public-v13';
const ASSETS=['./','./index.html','./style.css','./main.js','./audio-capture.js','./welcome-illustration.js','./coach.svg','./stadium.svg','./icon.svg','./icon-192.png','./icon-512.png','./icon-maskable.png','./manifest.webmanifest'];
const VOICE=['opening','returning','plan','match','tennis','leather','bowler','full','short','specify','pressure','fitness','field','gear','injury','redirect','clarify'].flatMap(key=>['en','hi'].map(l=>`./voice/${l}-${key}.mp3`));
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll([...ASSETS,...VOICE])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('cricbuddy-public-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin||!u.pathname.startsWith(new URL(self.registration.scope).pathname))return;
 if(u.pathname.includes('/api/'))return;
 if(r.mode==='navigate'){e.respondWith(fetch(r).catch(()=>caches.match('./index.html')));return;}
 if(/\/(main\.js|style\.css)$/.test(u.pathname)){e.respondWith(fetch(r).then(response=>{if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(r,copy));}return response;}).catch(()=>caches.match(r)));return;}
 if(r.headers.has('Range')&&u.pathname.endsWith('.mp3')){
  e.respondWith((async()=>{const found=await caches.match(r.url);if(!found)return fetch(r);
   const bytes=await found.arrayBuffer(),m=/^bytes=(\d+)-(\d*)$/.exec(r.headers.get('Range'));
   if(!m)return fetch(r);const start=+m[1],end=Math.min(m[2]?+m[2]:bytes.byteLength-1,bytes.byteLength-1);
   return start>end?new Response(null,{status:416,headers:{'Content-Range':`bytes */${bytes.byteLength}`}}):new Response(bytes.slice(start,end+1),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Range':`bytes ${start}-${end}/${bytes.byteLength}`,'Content-Length':end-start+1,'Accept-Ranges':'bytes'}});
  })());return;
 }
 e.respondWith(caches.match(r).then(v=>v||fetch(r)));
});
