/* keeps a copy of the app on the phone so it opens without internet. It never sees the diary entries. */
const P='vintage-cup-',V=P+'58adbe51';
const CORE=['./','manifest.webmanifest','apple-touch-icon.png','icon-192.png','icon-512.png','icon-512-maskable.png'];
const FONTS=["https://raw.githubusercontent.com/google/fonts/main/ofl/berkshireswash/BerkshireSwash-Regular.ttf", "https://raw.githubusercontent.com/google/fonts/main/ofl/delius/Delius-Regular.ttf"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(async c=>{
  await c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})));
  await Promise.all(FONTS.map(u=>fetch(u,{mode:'cors',credentials:'omit'}).then(r=>r.ok&&c.put(u,r)).catch(()=>{})));
}).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith(P)&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url),mine=r.url.startsWith(self.registration.scope);
  if(r.mode==='navigate'&&mine){
    /* newest version when online, the saved copy when offline or slow */
    e.respondWith((async()=>{const c=await caches.open(V),saved=await c.match('./');
      const net=fetch(u.pathname,{cache:'no-cache'}).then(async res=>{if(!res.ok)throw 0;if(!res.redirected)await c.put('./',res.clone());return res});e.waitUntil(net.then(()=>{},()=>{}));
      if(!saved)return net;
      return Promise.race([net,new Promise(ok=>setTimeout(()=>ok(saved.clone()),3000))]).catch(()=>saved.clone());
    })());return;
  }
  if(mine||FONTS.includes(r.url))e.respondWith((async()=>{const c=await caches.open(V),m=await c.match(r.url);if(m)return m;const res=await fetch(r);if(res.ok)e.waitUntil(c.put(r.url,res.clone()));return res})());
});
