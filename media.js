// Arquivos publicados são recuperáveis. Os vídeos pessoais da v1.0 ficam no IndexedDB.
const catalog=new Map()
const illustrations=new Set(['squat','bridge','side','wall','bird','tap','hinge','wraise','kick','calf'])
const mediaKey=id=>illustrations.has(id)?'fit-'+id+'.mp4':'videos/'+id+'.mp4'
async function loadMedia(){
 const ids=new Set([...document.querySelectorAll('[data-media]')].map(el=>el.dataset.media))
 for(const id of ids){
  const local=state.videos.includes(id)
  const blob=local?await read('mp4:'+id):catalog.get(id)
  const label=blob?'Vídeo disponível':illustrations.has(id)?'Carregando animação…':'Sem vídeo'
  for(const badge of document.querySelectorAll('[data-badge="'+id+'"]'))badge.textContent=' · '+label
  for(const slot of document.querySelectorAll('[data-media="'+id+'"]')){
   if(slot.querySelector('video'))continue
   if(!blob&&!illustrations.has(id)){slot.innerHTML='<p>'+label+'</p>';continue}
   const v=document.createElement('video')
   v.controls=v.loop=v.playsInline=v.muted=true
   if(!local&&illustrations.has(id)){
    v.autoplay=true
    v.defaultMuted=true
    v.setAttribute('aria-label','Demonstração animada do exercício')
   }
   v.preload='auto'
   v.src=blob?URL.createObjectURL(blob):mediaKey(id)
   if(blob)urls.push(v.src)
   v.onerror=()=>{if(!blob&&catalog.has(id)){slot.replaceChildren();loadMedia()}else slot.textContent='Vídeo indisponível. Reconecte e reabra o treino.'}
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
   if(!cached)await cache.put(url,new Response(file)).catch(console.warn)
   catalog.set(id,file)
   await loadMedia()
  }catch{console.warn('Vídeo indisponível',id)}
 }
}
window.addEventListener('online',()=>syncMedia().catch(console.warn))
