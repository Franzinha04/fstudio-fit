const prefix = 'fstudio-fit-' + self.registration.scope + ':'
const version = prefix + '1'
self.oninstall = e => e.waitUntil(caches.open(version).then(c =>
  c.addAll(['./','index.html','style.css','app.js','programa.json','manifest.webmanifest','192.png','512.png'])
))
self.onactivate = e => e.waitUntil(caches.keys().then(keys =>
  Promise.all(keys.filter(k => k.startsWith(prefix) && k !== version).map(k => caches.delete(k)))
).then(() => clients.claim()))
self.onfetch = e => {
  if (e.request.method === 'GET') e.respondWith(caches.open(version).then(async c =>
    await c.match(e.request,{ignoreSearch:true}) || fetch(e.request)))
}
