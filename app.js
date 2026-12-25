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
const upload = (title,act) => `<label class="upload">${title}<input hidden type="file" accept="${'.json'}" data-file="${act}"></label>`
const dateKey = d => new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)
const today = () => dateKey(new Date())
const shift = (d,n) => new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10)
const diff = (a,b) => Math.round((Date.parse(a)-Date.parse(b))/86400000)
const monday = d => shift(d,-((new Date(d).getUTCDay()+6)%7))
const fmt = (d,options={day:'numeric',month:'long'}) => new Date(d).toLocaleDateString('pt-BR',{...options,timeZone:'UTC'})
const levels = ['Fácil','Médio','Difícil']
let db,state,page=0,selected=today(),urls=[],busy=false
const valid = condition => {if(!condition) throw Error('Dados inválidos. Confira o formato no README.')}
const num = (v,max,min=1) => Number.isInteger(v)&&v>=min&&v<=max
const str = v => typeof v==='string' && v.trim().length>0
const idOK = v => str(v)&&/^[a-zA-Z0-9_-]{1,64}$/.test(v)
const dayOK = d => str(d)&&/^\d{4}-\d\d-\d\d$/.test(d)&&shift(d,0)===d
function validate(p){
 valid(str(p.name)&&typeof p.demo==='boolean'&&Array.isArray(p.exercises)&&Array.isArray(p.week)&&[7,56].includes(p.week.length)&&p.week.some(Boolean))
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
// Conserve as metas originais de cada sessão que já tem registros.
function minimumTargets(data){
 const week=data.program.week
 if(!week.some(w=>w?.items.some(i=>i.sets<3||i.reps<15)))return data
 const logged=new Set(data.logs.filter(l=>l.cycle===data.cycle).map(l=>diff(l.day,data.start)))
 const days=Array.from({length:56},(_,n)=>{
  const w=week[n%week.length]
  if(!w||logged.has(n))return w
  return {...w,items:w.items.map(i=>({...i,sets:Math.max(3,i.sets),reps:Math.max(15,i.reps)}))}
 })
 return {...data,program:{...data.program,week:days}}
}
function save(next,media=[],clear=false){
 next=minimumTargets(next)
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
 return n>=0&&n<56?state.program.week[n%state.program.week.length]:null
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
 return ` <div class="row"><h1>${btn(selected===today()?'Hoje':fmt(selected),'toggle','flat title')}</h1>${btn(icon('calendar')+' '+fullDate(selected),'toggle','flat')}</div>
 ${month?monthView():`<div class="week">${days.map((d,i)=>dayButton(d,'<small>'+weekdays[i]+'</small>')).join('')}</div>`}
  <section class="hero">${wave}<div class="tag">${selected===today()?'Treino de hoje':'Programação'}${state.program.demo?' · Demo':''}</div>
 ${w?.phase?'<p>Semana '+(1+Math.floor(diff(selected,state.start)/7))+' · '+esc(w.phase)+'</p>':''}
 <h1>${w?esc(w.name):diff(selected,state.start)<0?'Fora do ciclo':diff(selected,state.start)>=56?'Ciclo encerrado':'Descanso'}</h1>
 <p>${w?w.items.length+' exercícios · '+total(w)+' séries':esc(state.program.name)}</p>
 ${btn(w?(complete(l)?'✓ Consultar treino':selected===today()?icon('play')+(l?' Continuar treino':' Iniciar treino'):'Ver treino '+icon('arrow')):'Ver treinos '+icon('arrow'),w?'open':'nav:1','primary wide')}</section>
 ${records(selected).filter(r=>r!==l||selected!==today()).map(logCard).join('')}
 ${state.program.demo?cycleOffer():''}
 <div class="row"><h2>Progresso semanal</h2>${btn('Histórico '+icon('arrow'),'nav:2','flat')}</div>
 <section class="row" style="justify-content:start;gap:18px"><div class="ring" style="--fill:${100*done/(target||1)}%">${done}/${target}</div><div><b>Treinos concluídos</b><p>${fmt(start,{day:'numeric',month:'short'})} – ${fmt(days[6],{day:'numeric',month:'short'})}</p></div></section>
 <section><div class="row"><b>Ciclo de treino</b><em>Dia ${count} de 56</em></div><div class="track"><div style="width:${100*count/56}%"></div></div>
 ${events.map(([k,label])=>state.seen.includes(k)?'':`<p>${n>=k?'🔔 ':''}${label} · ${fmt(shift(state.start,k-1))}</p>`+(n>=k?btn('Marcar como revisada','seen:'+k):'')).join('')}
 ${n>=56?btn('Iniciar novo ciclo','restart'):''}</section>`
}
// A alteração só vale para sessões futuras do ciclo, após confirmação.
async function reviewEffort(log,item){
 if(log.demo||log.entries.length<item.sets)return
 const order=log.work.items.flatMap(i=>Array(i.sets).fill(i))
 if(order[log.entries.length]===item)return
 const entries=log.entries.slice(-item.sets)
 if(item.reps>=20||!entries.every(e=>e.level==='Fácil'&&e.reps>=item.reps))return
 const reps=item.reps+1
 const program=structuredClone(state.program)
 const day=diff(log.day,state.start)
 const schedule=Array.from({length:56},(_,n)=>structuredClone(program.week[n%program.week.length]))
 let changed=false
 schedule.forEach((work,n)=>{
  if(!work||Boolean(work.light)!==Boolean(log.work.light)||n<=day||session(shift(state.start,n)))return
  for(const target of work.items){
   if(target.id!==item.id||target.reps!==item.reps||!!target.perSide!==!!item.perSide)continue
   target.reps=reps
   changed=true
  }
 })
 if(!changed)return
 const question=exercise(item.id).name+' · Todas as séries foram fáceis.\n\nAumentar de '+item.reps+' para '+reps+' repetições'+(item.perSide?' por lado':'')+' nas próximas sessões deste ciclo com a mesma meta?\n\nCancelar mantém a meta atual.'
 if(!confirm(question))return
 program.week=schedule
 await save({...state,program,originalProgram:state.originalProgram||state.program})
}
async function record(){
 valid(selected===today())
 const w=plan(selected),next=structuredClone(state)
 let l=next.logs.find(l=>l.day===selected&&l.cycle===state.cycle)
 if(!l){
  l={day:selected,cycle:state.cycle,program:state.program.name,demo:state.program.demo,work:w,entries:[],snapshots:w.items.map(i=>exercise(i.id))}
  next.logs.push(l)
 }
 const item=l.work.items.flatMap(i=>Array(i.sets).fill(i))[l.entries.length]
 l.entries.push({name:exercise(item.id).name,reps:Number($('form input').value),level:$('select').value})
 l.until=complete(l)?0:Date.now()+item.rest*1000
 await save(next)
 await reviewEffort(l,item)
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
 if(s.originalProgram)validate(s.originalProgram)
 const keys=new Set()
 for(const l of s.logs){
  if(l.snapshots)valid(Array.isArray(l.snapshots)&&l.snapshots.length===l.work.items.length&&l.snapshots.every((x,i)=>x.id===l.work.items[i].id&&[x.name,x.muscles,x.instructions,x.care].every(str)))
  const key=l.day+':'+l.cycle
  valid(dayOK(l.day)&&num(l.cycle,s.cycle)&&!keys.has(key)&&str(l.program)&&typeof l.demo==='boolean'&&Number.isFinite(l.until))
  keys.add(key)
  valid(str(l.work.name)&&Array.isArray(l.work.items)&&l.work.items.every(i=>idOK(i.id)&&num(i.sets,50)&&num(i.rest,3600,0)&&num(i.reps,999)))
  valid(Array.isArray(l.entries)&&l.entries.length>0&&l.entries.length<=total(l.work)&&l.entries.every(e=>str(e.name)&&(levels.includes(e.level)||e.level==='Moderada')&&num(e.reps,999,0)))
  if(l.cycle===s.cycle)valid(diff(l.day,s.start)>=0&&diff(l.day,s.start)<56&&JSON.stringify(l.work)===JSON.stringify(s.program.week[diff(l.day,s.start)%s.program.week.length]))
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
 case 'nav':page=+v;selected=today();month=practice=preview=null;break
 case 'toggle':month=month?null:selected.slice(0,8)+'01';break
 case 'month':month=v.slice(0,8)+'01';break
 case 'day':selected=v;month=null;break
 case 'today':selected=today();month=null;break
 case 'back':page=returnPage;practice=preview=null;break
 case 'open':
 case 'preview':
 case 'log':{
  returnPage=page
  preview=practice=null
  if(a==='log'){
   const l=state.logs[+v]
   selected=l.day
   let offset=0
   preview={...l.work,items:l.work.items.map((i,j)=>{
    const oldName=l.entries[offset]?.name
    offset+=i.sets
    return {...i,snapshot:l.snapshots?.[j],oldName}
   })}
  }else if(v){
   selected=v
   if(v!==today())preview=plan(v)
  }
  page=4
  break
 }
 case 'single':
 case 'practice':{
  const w=preview||plan(selected)
  practice=v?{...w,items:[w.items[+v]]}:w
  practiceIndex=practiceUntil=0
  break
 }
 case 'stop':practice=null;break
 case 'start':{
  const input=$('#start'),start=input.value
  if(!input.reportValidity()||start===state.start)return
  valid(dayOK(start))
  const current=state.logs.filter(l=>l.cycle===state.cycle)
  const changed=current.some(l=>{
   const n=diff(l.day,start)
   return n<0||n>=56||JSON.stringify(l.work)!==JSON.stringify(state.program.week[n%state.program.week.length])
  })
  if(changed&&!confirm('A nova agenda difere dos registros existentes. Iniciar outro ciclo mantendo o anterior no histórico?'))return
  await save({...state,start,seen:[],cycle:state.cycle+Number(changed)})
  selected=start
  page=0
  break
 }
 case 'seen':await save({...state,seen:[...state.seen,+v]});break
 case 'clock':return toggleClock()
 case 'record':
  if(restEnd()>Date.now())return
  enableSound()
  if(practice){
   const item=practice.items.flatMap(i=>Array(i.sets).fill(i))[practiceIndex++]
   practiceUntil=Date.now()+item.rest*1000
   if(practiceIndex===total(practice))practice=null
  }else await record()
  break
 case 'builtin':
 case 'program':
 case 'restart':{
  const program=a==='builtin'?validate(await (await fetch('ciclo.json')).json()):file?validate(JSON.parse(await file.text())):(state.originalProgram||state.program)
  if(confirm('Iniciar novo ciclo hoje com '+program.name+'? O histórico será preservado.')){
   await save({...state,program,originalProgram:null,start:today(),seen:[],cycle:state.cycle+1})
   page=0;selected=today()
  }
  break
 }
 case 'export':return download('evolucao.json',state.logs.filter(l=>!l.demo))
 case 'backup':return backup()
 case 'restore':await restore(JSON.parse(await file.text()));selected=today();break
 case 'calendar':return calendar()
 }
 resetClock()
 await render()
 if(['nav','open','preview','log','single','practice','start','program','restart'].includes(a))scrollTo(0,0)
 if(['open','preview','single','practice','record','stop'].includes(a)){
  const current=$('#current')
  if(current)scrollTo(0,scrollY+current.getBoundingClientRect().top-10)
  else scrollTo(0,0)
 }
}
async function render(){
 urls.forEach(u=>URL.revokeObjectURL(u))
 urls=[]
 $('nav').innerHTML=Object.keys(icons).slice(0,4).map((k,i)=>btn(icon(k)+k,'nav:'+i,(page===4?1:page)===i?'active':'')).join('')
 main.innerHTML=[home,library,historyView,settings,training][page]()+
 (state.program.demo?'<p style="margin-top:16px">Demonstração · Sem prescrição personalizada.</p>':'')
 tick()
 await loadMedia()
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

}
async function init(){
 db=await new Promise((resolve,reject)=>{
  const r=indexedDB.open('fstudio-fit',1)
  r.onupgradeneeded=()=>r.result.createObjectStore('local')
  r.onsuccess=()=>resolve(r.result)
  r.onerror=()=>reject(r.error)
 })
 state=await read('state')
 if(state)state=minimumTargets(state)
 if(!state)await save({program:validate(await (await fetch('programa.json')).json()),cycle:1,start:today(),seen:[],logs:[],videos:[]})
 await render()
 syncMedia().catch(console.warn)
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
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(()=>navigator.serviceWorker.ready).then(()=>$('#status').textContent='Offline disponível').catch(()=>$('#status').textContent='Offline indisponível')
