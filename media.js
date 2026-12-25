// Arquivos publicados são recuperáveis. Os vídeos pessoais da v1.0 ficam no IndexedDB.
const catalog=new Map()
const mediaKey=id=>'videos/'+id+'.mp4'
async function loadMedia(){
 const ids=new Set([...document.querySelectorAll('[data-media]')].map(el=>el.dataset.media))
 for(const id of ids){
  const local=state.videos.includes(id)
  const blob=local?await read('mp4:'+id):catalog.get(id)
  const label=blob?'Vídeo offline':'Sem vídeo'
  for(const badge of document.querySelectorAll('[data-badge="'+id+'"]'))badge.textContent=' · '+label
  for(const slot of document.querySelectorAll('[data-media="'+id+'"]')){
   if(slot.querySelector('video'))continue
   if(!blob){slot.innerHTML='<p>'+label+'</p>';continue}
   const v=document.createElement('video')
   v.controls=v.loop=v.playsInline=v.muted=true
   v.preload='metadata'
   v.src=URL.createObjectURL(blob)
   urls.push(v.src)
   v.onerror=()=>slot.textContent='Vídeo incompatível'
   slot.replaceChildren(v)
  }
 }
}
async function syncMedia(){
 const cache=await caches.open('fit-videos-'+new URL('./',location.href))
 const ids=await (await fetch('videos.json')).json()
 for(const id of ids.filter(idOK)){
  const url=mediaKey(id)
  try{
   const cached=await cache.match(url)
   const response=cached||await fetch(url)
   if(!response.ok)continue
   const file=await checkVideo(await response.blob())
   if(!cached)await cache.put(url,new Response(file))
   catalog.set(id,file)
   await loadMedia()
  }catch{console.warn('Vídeo indisponível',id)}
 }
}
window.addEventListener('online',()=>syncMedia().catch(console.warn))
