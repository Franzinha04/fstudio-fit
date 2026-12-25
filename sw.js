const prefix = 'fstudio-fit-' + self.registration.scope + ':'
const version = prefix + '1.5'
self.oninstall = e => e.waitUntil(caches.open(version).then(c =>
  c.addAll(['fit-squat.mp4','fit-bridge.mp4','fit-side.mp4','fit-wall.mp4','fit-bird.mp4','fit-hinge.mp4','fit-calf.mp4','fit-tap.mp4','fit-kick.mp4','fit-wraise.mp4','ciclo.json','views.js','media.js','videos.json','./','index.html','style.css','app.js','programa.json','manifest.webmanifest','192.png','512.png'].map(path=>new Request(path,{cache:'reload'}))).then(()=>self.skipWaiting())
))
self.onactivate = e => e.waitUntil(caches.keys().then(keys =>
  Promise.all(keys.filter(k => k.startsWith(prefix) && k !== version).map(k => caches.delete(k)))
).then(() => clients.claim()))
self.onfetch = e => {
  if(e.request.url===new URL("videos.json",self.registration.scope).href){
    e.respondWith(caches.open(version).then(async cache=>{
      try{
        const response=await fetch(e.request,{cache:"no-cache"})
        if(response.ok && Array.isArray(await response.clone().json())){
          await cache.put(e.request,response.clone())
          return response
        }
      }catch{}
      return cache.match(e.request)
    }))
    return
  }
  if (e.request.method === 'GET') e.respondWith(caches.open(version).then(async c =>
    await c.match(e.request,{ignoreSearch:true}) || fetch(e.request)))
}
