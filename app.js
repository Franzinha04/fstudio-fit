'use strict'
const $ = s => document.querySelector(s)
const main = $('main')
const icons = {
 Início:'M3 10 12 3 21 10V21H15V14H9V21H3Z',
 Treinos:'M3 9v6m4-9v12m10-12v12m4-9v6M7 12h10',
 Histórico:'M4 20v-6m8 6V4m8 16V9',
 Ajustes:'M3 7h5m4 0h9M3 17h10m4 0h4M8 5h4v4H8zM13 15h4v4h-4z',
 arrow:'M4 12h16m-7-7 7 7-7 7', play:'M6 4v16l13-8z', calendar:'M3 5h18v16H3zM3 10h18M8 3v4m8-4v4'
}
const icon = key => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${icons[key]}"/></svg>`
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const btn = (title,act,cls='wide') => `<button class="${cls}" data-action="${act}">${title}</button>`
const upload = (title,act) => `<label class="upload">${title}<input hidden type="file" accept="${act.startsWith('video')?'video/mp4,.mp4':'.json'}" data-file="${act}"></label>`
const dateKey = d => new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)
const today = () => dateKey(new Date())
const shift = (d,n) => new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10)
const diff = (a,b) => Math.round((Date.parse(a)-Date.parse(b))/86400000)
const monday = d => shift(d,-((new Date(d).getUTCDay()+6)%7))
const fmt = (d,options={day:'numeric',month:'long'}) => new Date(d).toLocaleDateString('pt-BR',{...options,timeZone:'UTC'})
const levels = ['Fácil','Moderada','Difícil']
let db,state,page=0,selected=today(),period=1,cursor=today(),urls=[],busy=false
const valid = condition => {if(!condition) throw Error('Dados inválidos. Confira o formato no README.')}
const num = (v,max,min=1) => Number.isInteger(v)&&v>=min&&v<=max
const str = v => typeof v==='string' && v.trim().length>0
const idOK = v => str(v)&&/^[a-zA-Z0-9_-]{1,64}$/.test(v)
const dayOK = d => str(d)&&/^\d{4}-\d\d-\d\d$/.test(d)&&shift(d,0)===d
function validate(p){
 valid(str(p.name)&&typeof p.demo==='boolean'&&Array.isArray(p.exercises)&&Array.isArray(p.week)&&p.week.length===7&&p.week.some(Boolean))
 const ids=new Set()
 for(const x of p.exercises){
  valid(idOK(x.id)&&!ids.has(x.id)&&[x.name,x.instructions,x.muscles,x.care].every(str))
  ids.add(x.id)
 }
 for(const w of p.week){
  if(w===null)continue
  valid(str(w.name)&&Array.isArray(w.items)&&w.items.length)
  for(const i of w.items) valid(ids.has(i.id)&&num(i.sets,50)&&num(i.reps,999)&&num(i.rest,3600,0))
 }
 return p
}
function read(key){
 return new Promise((resolve,reject)=>{
  const r=db.transaction('local').objectStore('local').get(key)
  r.onsuccess=()=>resolve(r.result)
  r.onerror=()=>reject(r.error)
 })
}
function save(next,media=[],clear=false){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('local','readwrite'),store=tx.objectStore('local')
  tx.oncomplete=()=>{state=next;resolve()}
  tx.onabort=()=>reject(Error('Não foi possível salvar. Verifique o espaço disponível.'))
  if(clear)store.clear()
  for(const [id,file] of media) file?store.put(file,'mp4:'+id):store.delete('mp4:'+id)
  store.put(next,'state')
 })
}
const plan = d => {
 const n=diff(d,state.start)
 return n>=0&&n<56?state.program.week[n%7]:null
}
const session = d => state.logs.find(l=>l.day===d&&l.cycle===state.cycle)
const total = w => w.items.reduce((n,i)=>n+i.sets,0)
const complete = l => l && l.entries.length===total(l.work)
const exercise = id => state.program.exercises.find(x=>x.id===id)
const events = [[28,'Avaliação intermediária'],[56,'Revisão do ciclo']]
const wave = `<svg class="art" viewBox="0 0 300 260" preserveAspectRatio="none" fill="none"><defs><linearGradient id="wave"><stop stop-color="#8bfbb3" stop-opacity="0"/><stop offset=".72" stop-color="#acffce"/><stop offset="1" stop-color="#57dd96"/></linearGradient></defs>${Array.from({length:55},(_,i)=>`<path stroke="url(#wave)" stroke-width=".8" opacity="${.85-i*.011}" d="M0 ${185+i} C145 ${210-i*4} 150 ${-50+i*6} 320 ${64+i*1.7}"/>`).join('')}</svg>`
function home(){
 const n=diff(today(),state.start)+1,w=plan(selected),l=session(selected),start=monday(selected)
 const days=Array.from({length:7},(_,i)=>shift(start,i))
 const done=days.filter(d=>complete(session(d))).length,target=days.filter(plan).length
 const count=Math.min(56,Math.max(0,n))
 return `<div class="row"><h1>${selected===today()?'Hoje':fmt(selected)}</h1>${btn(icon('calendar')+' '+fmt(today()),'today','flat')}</div>
 <div class="week">${days.map((d,i)=>btn(`<small>${['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'][i]}</small>${+d.slice(-2)}<i class="${plan(d)?'due':''}"></i>`,'day:'+d,d===selected?'selected':'')).join('')}</div>
 <section class="hero">${wave}<div class="tag">${selected===today()?'Treino de hoje':'Programação'}${state.program.demo?' · Demo':''}</div>
 <h1>${w?esc(w.name):diff(selected,state.start)<0?'Fora do ciclo':diff(selected,state.start)>=56?'Ciclo encerrado':'Descanso'}</h1>
 <p>${w?w.items.length+' exercícios · '+total(w)+' séries':esc(state.program.name)}</p>
 ${btn(w?(complete(l)?'✓ Treino concluído':selected===today()?icon('play')+(l?' Continuar treino':' Iniciar treino'):'Ver treino '+icon('arrow')):'Ver treinos '+icon('arrow'),w?'open':'nav:1','primary wide')}</section>
 <div class="row"><h2>Progresso semanal</h2>${btn('Histórico '+icon('arrow'),'nav:2','flat')}</div>
 <section class="row" style="justify-content:start;gap:18px"><div class="ring" style="--fill:${100*done/(target||1)}%">${done}/${target}</div><div><b>Treinos concluídos</b><p>${fmt(start,{day:'numeric',month:'short'})} – ${fmt(days[6],{day:'numeric',month:'short'})}</p></div></section>
 <section><div class="row"><b>Ciclo de treino</b><em>Dia ${count} de 56</em></div><div class="track"><div style="width:${100*count/56}%"></div></div>
 ${events.map(([k,label])=>state.seen.includes(k)?'':`<p>${n>=k?'🔔 ':''}${label} · ${fmt(shift(state.start,k-1))}</p>`+(n>=k?btn('Marcar como revisada','seen:'+k):'')).join('')}
 ${n>=56?btn('Iniciar novo ciclo','restart'):''}</section>`
}
function info(x){
 return `<p><em>${esc(x.muscles)}</em></p><p>${esc(x.instructions)}</p><p><b>Cuidados</b> · ${esc(x.care)}</p>${state.videos.includes(x.id)?`<video controls loop playsinline muted preload="metadata" data-id="${x.id}"></video>`:''}`
}
function library(){
 return `<h1>Treinos</h1><h2>${esc(state.program.name)}</h2>${state.program.week.map((w,i)=>w?btn(`<span><small>Dias ${i+1}, ${i+8}… do ciclo</small><br>${esc(w.name)}</span>${icon('arrow')}`,'preview:'+i,'tile'):'').join('')}
 <h2>Biblioteca de exercícios</h2>${state.program.exercises.map(x=>`<details><summary>${esc(x.name)}</summary>${info(x)}${upload('Importar MP4 offline','video:'+x.id)}${state.videos.includes(x.id)?btn('Remover vídeo','remove:'+x.id):''}</details>`).join('')}`
}
let preview
function training(){
 const active=preview===undefined&&selected===today()
 const w=preview??plan(selected)
 if(!w)return home()
 const l=active?session(selected):null
 let offset=0
 return btn('‹ Voltar','nav:'+(preview?1:0),'flat')+`<h1>${esc(w.name)}</h1>`+
 (active?`<section class="row timer"><b>${l?.entries.length||0}/${total(w)} séries</b><em id="timer"></em></section>`:'')+
 (complete(l)?btn('✓ Concluído · Ver histórico','nav:2','primary wide'):'')+
 w.items.map(i=>{
  const x=exercise(i.id),index=(l?.entries.length||0)-offset
  offset+=i.sets
  return `<section><h3>${esc(x.name)}</h3><p>${i.sets} séries × ${i.reps} repetições · ${i.rest}s de descanso</p>
  <details ${active&&index>=0&&index<i.sets?'open':''}><summary>Execução</summary>${info(x)}</details>
  ${!active||index<0?'':index>=i.sets?'<em>✓ Concluído</em>':`<form><h3>Série ${index+1} de ${i.sets}</h3><label>Repetições realizadas<input required type="number" inputmode="numeric" min="0" max="999" value="${i.reps}"></label><label>Dificuldade<select>${levels.map(v=>'<option>'+v+'</option>').join('')}</select></label><button class="primary wide">Concluir série</button></form>`}</section>`
 }).join('')
}
function tick(){
 const t=$('#timer'),s=Math.ceil(((session(today())?.until||0)-Date.now())/1000)
 if(t)t.textContent=s>0?'Descanso '+Math.floor(s/60)+':'+String(s%60).padStart(2,'0'):''
}
async function record(){
 valid(selected===today())
 const w=plan(selected),next=structuredClone(state)
 let l=next.logs.find(l=>l.day===selected&&l.cycle===state.cycle)
 if(!l){
  l={day:selected,cycle:state.cycle,program:state.program.name,demo:state.program.demo,work:w,entries:[]}
  next.logs.push(l)
 }
 const item=w.items.flatMap(i=>Array(i.sets).fill(i))[l.entries.length]
 l.entries.push({name:exercise(item.id).name,reps:Number($('form input').value),level:$('select').value})
 l.until=complete(l)?0:Date.now()+item.rest*1000
 await save(next)
}
function historyView(){
 const start=period===1?monday(cursor):period===2?cursor.slice(0,8)+'01':cursor
 const end=period===2?shift(shift(start,32).slice(0,8)+'01',-1):shift(start,period*6)
 const logs=state.logs.filter(l=>l.day>=start&&l.day<=end).reverse()
 return `<h1>Histórico</h1><section><div class="row">${['Dia','Semana','Mês'].map((s,i)=>btn(s,'period:'+i,i===period?'selected':'')).join('')}</div>
 <div class="row">${btn('‹','move:'+shift(start,-1),'flat')}${fmt(start)}${period?' – '+fmt(end):''}${btn('›','move:'+shift(end,1),'flat')}</div>
 <input aria-label="Data" type="date" value="${cursor}"><p>${logs.filter(complete).length} treinos concluídos · ${logs.reduce((a,l)=>a+l.entries.length,0)} séries</p></section>`+
 (logs.map(l=>`<details><summary>${fmt(l.day)} · ${esc(l.work.name)} ${complete(l)?'✓':'(parcial)'}</summary><p>${esc(l.program)} ${l.demo?'· Demonstração':''}</p>${l.entries.map(e=>`<p>${esc(e.name)} · ${e.reps} rep. · ${e.level}</p>`).join('')}</details>`).join('')||'<p>Sem registros neste período.</p>')+btn('Exportar todo o histórico','export')
}
function settings(){
 return `<h1>Ajustes</h1><section><b>${esc(state.program.name)}</b><p>Ciclo iniciado em ${fmt(state.start,{dateStyle:'long'})}</p>
 ${upload('Importar programa JSON','program')}${btn('Reiniciar ciclo','restart')}${btn('Exportar avaliações para calendário','calendar')}</section>
 <section><b>Dados locais</b><p>O backup inclui o programa, o histórico e os vídeos. Guarde o arquivo em local seguro.</p>
 ${btn('Exportar histórico JSON','export')}${btn('Criar backup completo','backup')}${upload('Restaurar backup','restore')}</section>
 <h2>Vídeos offline · ${state.videos.length}</h2>${btn('Adicionar na biblioteca','nav:1')}${state.videos.map(id=>btn('Remover · '+esc(exercise(id)?.name||id),'remove:'+id)).join('')}`
}
function download(name,data,type='application/json'){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([typeof data==='string'?data:JSON.stringify(data)],{type}))
 a.download='fstudio-'+name
 document.body.append(a)
 a.click()
 a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function calendar(){
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//FStudio Fit//PT']
 for(const [k,label] of events){
  const date=shift(state.start,k-1).replaceAll('-','')
  lines.push('BEGIN:VEVENT','UID:'+date+'-'+k+'@fstudio.fit','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z','DTSTART;VALUE=DATE:'+date,'SUMMARY:FStudio Fit - '+label,'END:VEVENT')
 }
 download('ciclo.ics',[...lines,'END:VCALENDAR',''].join('\r\n'),'text/calendar')
}
async function backup(){
 const media=[]
 for(const id of state.videos){
  const file=await read('mp4:'+id)
  const data=await new Promise((resolve,reject)=>{
   const r=new FileReader()
   r.onload=()=>resolve(r.result.split(',')[1])
   r.onerror=()=>reject(r.error)
   r.readAsDataURL(file)
  })
  media.push([id,data])
 }
 download('backup.json',{version:1,state,media})
}
async function checkVideo(file){
 valid(await file.slice(4,8).text()==='ftyp')
 return new Blob([file],{type:'video/mp4'})
}
async function restore({version,state:s,media}){
 valid(version===1&&dayOK(s.start)&&num(s.cycle,1e9)&&Array.isArray(s.logs)&&Array.isArray(s.seen)&&Array.isArray(s.videos)&&Array.isArray(media)&&media.length===s.videos.length)
 validate(s.program)
 const keys=new Set()
 for(const l of s.logs){
  const key=l.day+':'+l.cycle
  valid(dayOK(l.day)&&num(l.cycle,s.cycle)&&!keys.has(key)&&str(l.program)&&typeof l.demo==='boolean'&&Number.isFinite(l.until))
  keys.add(key)
  valid(str(l.work.name)&&Array.isArray(l.work.items)&&l.work.items.every(i=>idOK(i.id)&&num(i.sets,50)&&num(i.rest,3600,0)&&num(i.reps,999)))
  valid(Array.isArray(l.entries)&&l.entries.length>0&&l.entries.length<=total(l.work)&&l.entries.every(e=>str(e.name)&&levels.includes(e.level)&&num(e.reps,999,0)))
  if(l.cycle===s.cycle)valid(diff(l.day,s.start)>=0&&diff(l.day,s.start)<56&&JSON.stringify(l.work)===JSON.stringify(s.program.week[diff(l.day,s.start)%7]))
 }
 const files=[]
 for(const [id,data] of media){
  valid(idOK(id)&&id===s.videos[files.length]&&str(data))
  files.push([id,await checkVideo(new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))]))])
 }
 if(confirm('Substituir todos os dados locais pelo backup?'))await save(s,files,true)
}
async function action(code,file){
 const [a,v]=code.split(':')
 switch(a){
 case 'nav':page=+v;selected=cursor=today();break
 case 'day':selected=v;break
 case 'today':selected=today();break
 case 'open':preview=undefined;page=4;break
 case 'preview':preview=state.program.week[+v];page=4;break
 case 'period':period=+v;break
 case 'move':cursor=v;break
 case 'seen':await save({...state,seen:[...state.seen,+v]});break
 case 'record':await record();break
 case 'program':
 case 'restart':{
  const program=file?validate(JSON.parse(await file.text())):state.program
  if(confirm('Iniciar novo ciclo hoje com '+program.name+'? O histórico será preservado.')){
   await save({...state,program,start:today(),seen:[],cycle:state.cycle+1})
   page=0;selected=today()
  }
  break
 }
 case 'video':
  await save({...state,videos:[...new Set([...state.videos,v])]},[[v,await checkVideo(file)]])
  break
 case 'remove':
  if(confirm('Excluir este vídeo local?'))await save({...state,videos:state.videos.filter(id=>id!==v)},[[v,null]])
  break
 case 'export':return download('historico.json',state.logs)
 case 'backup':return backup()
 case 'restore':await restore(JSON.parse(await file.text()));selected=cursor=today();break
 case 'calendar':return calendar()
 }
 await render()
 if(['nav','open','preview','program','restart'].includes(a))scrollTo(0,0)
 if(a==='record')($('form')?.closest('section')||main).scrollIntoView({block:'center'})
}
async function render(){
 urls.forEach(u=>URL.revokeObjectURL(u))
 urls=[]
 $('nav').innerHTML=Object.keys(icons).slice(0,4).map((k,i)=>btn(icon(k)+k,'nav:'+i,(page===4?1:page)===i?'active':'')).join('')
 main.innerHTML=[home,library,historyView,settings,training][page]()+
 (state.program.demo?'<p style="margin-top:16px">Demonstração · Sem prescrição personalizada.</p>':'')
 tick()
 for(const video of document.querySelectorAll('video')){
  video.src=URL.createObjectURL(await read('mp4:'+video.dataset.id))
  urls.push(video.src)
 }
}
async function run(code,file){
 if(busy||!state)return
 busy=true
 try{await action(code,file)}
 catch(e){alert('Operação não concluída. '+e.message)}
 finally{busy=false}
}
document.onclick=e=>{
 const code=e.target.closest('[data-action]')?.dataset.action
 if(code)run(code)
}
document.onsubmit=e=>{e.preventDefault();run('record')}
document.onchange=e=>{
 const el=e.target
 if(el.files?.length){run(el.dataset.file,el.files[0]);el.value=''}
 if(el.type==='date'&&el.value)run('move:'+el.value)
}
async function init(){
 db=await new Promise((resolve,reject)=>{
  const r=indexedDB.open('fstudio-fit',1)
  r.onupgradeneeded=()=>r.result.createObjectStore('local')
  r.onsuccess=()=>resolve(r.result)
  r.onerror=()=>reject(r.error)
 })
 state=await read('state')
 if(!state)await save({program:validate(await (await fetch('programa.json')).json()),cycle:1,start:today(),seen:[],logs:[],videos:[]})
 await render()
 let lastDate=today()
 setInterval(()=>{
  if(lastDate!==today()&&!busy){
   lastDate=today()
   run('nav:0')
  }
  tick()
 },500)
}
init().catch(e=>main.textContent='Erro ao carregar. '+e.message)
$('#status').textContent='Local'
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>$('#status').textContent='Offline disponível').catch(()=>$('#status').textContent='Offline indisponível')
