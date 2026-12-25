const version='1.3'
let month, preview, returnPage, practice, practiceIndex=0, practiceUntil=0
const weekdays=['Seg','Ter','Qua','Qui','Sex','Sáb','Dom']
const statuses=['Concluído','Parcial','Programado','Descanso']
const records=d=>state.logs.filter(l=>l.day===d).reverse()
function dayStatus(d){
 const l=session(d) || records(d).find(l=>l.demo===state.program.demo)
 return l?(complete(l)?0:1):plan(d)?2:diff(d,state.start)>=0&&diff(d,state.start)<56?3:4
}
function dayButton(d,label=''){
 const s=dayStatus(d)
 return btn(`${label}<span>${+d.slice(-2)}</span><i class="mark s${s}" aria-label="${statuses[s]||'Fora do ciclo'}"></i>`,'day:'+d,(d===selected?'selected ':'')+(d===today()?'today':''))
}
function monthView(){
 const end=shift(shift(month,32).slice(0,8)+'01',-1)
 return `<section class="month"><div class="row">${btn('‹','month:'+shift(month,-1),'flat')}<b>${fmt(month,{month:'long',year:'numeric'})}</b>${btn('›','month:'+shift(end,1),'flat')}</div>
 <div class="week">${weekdays.map(d=>'<small>'+d+'</small>').join('')}
 ${'<span></span>'.repeat(diff(month,monday(month)))}${Array.from({length:diff(end,month)+1},(_,i)=>dayButton(shift(month,i))).join('')}</div>
 <div class="legend">${statuses.map((s,i)=>`<small><i class="mark s${i}"></i>${s}</small>`).join('')}</div>
 ${btn('Voltar para hoje','today','flat wide')}</section>`
}
const fullDate=d=>fmt(d,{day:'numeric',month:'short',year:'numeric'})
const bar=(n,t)=>`<div class="track"><div style="width:${100*n/t}%"></div></div>`
function logCard(l){
 const n=l.entries.length,t=total(l.work)
 let offset=0
 const lines=l.work.items.map(i=>{
  const entries=l.entries.slice(offset,offset+i.sets)
  offset+=i.sets
  return entries.length?`<p><b>${esc(entries[0].name)}</b> · ${entries.length}/${i.sets}</p>${entries.map((e,j)=>`<small>Série ${j+1} · ${e.reps} rep.${i.perSide?" por lado":""} · ${e.level}</small><br>`).join('')}`:''
 }).join('')
 return `<details class="log"><summary><small>${fullDate(l.day)} · ${l.demo?'Demonstração':'Treino'} · ${complete(l)?'Concluído':'Parcial'}</small>
 <h3>${esc(l.work.name)}</h3><p>${esc([...new Set(l.entries.map(e=>e.name))].join(' · '))}</p>
 <p>${n} de ${t} séries concluídas</p>${bar(n,t)}</summary>
 <p>${esc(l.program)}</p>${lines}${btn('Consultar ou repetir','log:'+state.logs.indexOf(l))}</details>`
}
function groupLogs(logs){
 let prev=''
 return logs.sort((a,b)=>b.day.localeCompare(a.day)).map(l=>{
  const title=fmt(l.day,{month:'long',year:'numeric'})
  const heading=title===prev?'':'<h2>'+title+'</h2>'
  prev=title
  return heading+logCard(l)
 }).join('')
}
function historyView(){
 const logs=[...state.logs].reverse()
 const real=logs.filter(l=>!l.demo),demo=logs.filter(l=>l.demo)
 return '<h1>Histórico</h1>'+groupLogs(real)+
 (!real.length?'<p>Nenhum treino definitivo registrado.</p>':'')+
 (demo.length?`<details ${real.length?'':'open'}><summary>Demonstrações · ${demo.length}</summary>${groupLogs(demo)}</details>`:'')
}
function cycleOffer(){
 return `<section><b>Força em casa · 8 semanas</b><p>3 dias de força, 2 de movimento leve e 2 de descanso por semana. Só com o peso corporal. Programa geral, sem avaliação individual.</p>
 <p>Aqueça por 5 minutos. Termine cada série sentindo que ainda conseguiria fazer 2 ou 3 repetições. Avance apenas com boa execução e recuperação. Se precisar, descanse nos dias leves. Pare se sentir dor ou tontura.</p>
 <details><summary>Equipamentos para mais adiante</summary><p>O colchonete é opcional. Comece sem carga. Quando as séries ficarem fáceis, veja as opções em Como executar. Escolha só uma mudança por vez, sem aumentar simultaneamente séries, carga e repetições.</p><p>Um elástico longo também pode servir para uma futura remada. As animações mostram apenas a versão sem carga.</p></details>
 ${btn('Iniciar ciclo de 8 semanas' ,'builtin','wide primary')}</section>`
}
function settings(){
 return `<div class="row"><h1>Ajustes</h1><small>FStudio Fit v${version}</small></div>
 <section><b>${esc(state.program.name)}</b>
 <label>Início do ciclo<input type="date" id="start" value="${state.start}" required></label>
 ${btn('Salvar início','start')}${events.map(([k,s])=>'<p>'+s+' · '+fullDate(shift(state.start,k-1))+'</p>').join('')}
 ${btn('Exportar para calendário','calendar')}${btn('Reiniciar ciclo hoje','restart','wide flat')}</section>
 ${cycleOffer()}<section><b>Programa e dados</b>${upload('Importar programa JSON','program')}
 ${btn('Exportar evolução JSON','export')}${btn('Criar backup completo','backup')}${upload('Restaurar backup','restore')}</section>`
}

// Miniaturas vetoriais originais. As áreas verdes indicam a região trabalhada.
function thumb(x){
 const marks={squat:'M19 37l-3 13m13-13 3 13',bridge:'M18 36h12',side:'M16 35v6m16-6v6',wall:'M18 21h12M12 22l-2 6m26-6 2 6',bird:'M24 25v7'}
 return `<svg class="thumb" viewBox="0 0 48 64" aria-hidden="true"><g stroke="#81958a" stroke-linecap="round" fill="none"><circle cx="24" cy="9" r="5" fill="#81958a"/><path stroke-width="6" d="M8 33l6-14h20l6 14M20 34l-5 24m13-24 5 24"/><path stroke-width="15" d="M24 22v13"/><path stroke="#acf4c3" stroke-width="6" d="${Object.hasOwn(marks,x.id)?marks[x.id]:'M18 26h12m-6-6v12'}"/></g></svg>`
}
function info(x,show=true){
 return `<p><em>${esc(x.muscles)}</em></p><p>${esc(x.instructions)}</p><p><b>Cuidados</b> · ${esc(x.care)}</p>${x.optionalGear?'<p><b>Para mais adiante</b> · '+esc(x.optionalGear)+'</p>':''}${show?mediaSlot(x):''}`
}
function mediaSlot(x){
 return `<div data-media="${x.id}"></div>`
}
function library(){
 const days=Array.from({length:56},(_,i)=>shift(state.start,i)).filter(plan)
 const list=ds=>ds.map(d=>btn(`<span><small>${fullDate(d)} · ${statuses[dayStatus(d)]}</small><br>${esc(plan(d).name)}</span>${icon('arrow')}`,'preview:'+d,'tile')).join('')
 const future=days.filter(d=>d>=today())
 return `<h1>Treinos</h1><h2>${esc(state.program.name)}</h2>${list(future.slice(0,2))}
 <details><summary>Agenda completa</summary>${list(days)}</details>
 <h2>Biblioteca de exercícios</h2>${state.program.exercises.map(x=>`<details><summary class="exercise">${thumb(x)}<span>${esc(x.name)}<br><small>${esc(x.muscles)}</small><small data-badge="${x.id}"></small></span></summary>${info(x)}</details>`).join('')}`
}

// A consulta e a prática nunca escrevem no histórico.
function training(){
 const w=practice||preview||plan(selected)
 const l=preview?null:session(selected)
 const active=!preview&&selected===today()&&!complete(l)&&!practice
 let offset=0
 return btn('‹ Voltar','back','flat')+`<p>${fullDate(selected)}</p><h1>${esc(w.name)}</h1>`+
 (practice?'<p>Prática livre · Sem registro</p>'+btn('Encerrar prática','stop'):
 (complete(l)?'<em>✓ Treino concluído</em>':'')+btn('Praticar sem registrar','practice'))+
 w.items.map((i,j)=>{
  const x=i.snapshot||exercise(i.id)
  const index=(practice?practiceIndex:l?.entries.length||0)-offset
  offset+=i.sets
  const current=(active||practice)&&index>=0&&index<i.sets
  return `<section ${current?'id="current"':''}>${current&&w.light?'<p><em>Dia leve · Faça sem esforço ou descanse.</em></p>':''}<h3>${esc(x?.name||i.oldName||i.id)}</h3><p>${i.sets} séries × ${i.reps} repetições${i.perSide?" por lado":""} · ${i.rest}s de descanso</p>
  ${current?`<div class="timer row"><div><small data-counter="Série ${index+1} de ${i.sets}">Série ${index+1} de ${i.sets}</small><em id="timer" role="timer"></em></div><button id="clock" type="button" data-action="clock">Iniciar série</button></div>`:''}
  ${current&&x?mediaSlot(x):''}
  ${x?`<details><summary>Como executar</summary>${info(x,!current)}</details>`:'<p>Instruções indisponíveis no registro antigo.</p>'}
  ${!current?(active||practice)&&index>=i.sets?'<em>✓ Concluído</em>':'':`<form>${practice?'':`<div class="fields"><label>Repetições${i.perSide?" por lado":""}<input required type="number" inputmode="numeric" min="0" max="999" value="${i.reps}"></label><label>Dificuldade<select>${levels.map(v=>'<option>'+v+'</option>').join('')}</select></label></div>`}<button class="primary wide">Concluir série</button></form>`}
  ${practice?'':btn('Demonstrar exercício','single:'+j,'flat')}</section>`
 }).join('')
}
let audioContext,armed=0
function enableSound(){
 try{
  audioContext??=new (window.AudioContext||window.webkitAudioContext)()
  audioContext.resume().catch(()=>{})
 }catch{}
}
let started=0,elapsed=0
function resetClock(){started=elapsed=0}
function duration(seconds){
 return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0')
}
function restEnd(){return practice?practiceUntil:session(today())?.until||0}
async function toggleClock(){
 enableSound()
 if(restEnd()>Date.now()){
  if(practice)practiceUntil=0
  else{
   const next=structuredClone(state)
   next.logs[state.logs.indexOf(session(today()))].until=0
   await save(next)
  }
  armed=0
 }else if(started){
  elapsed+=Date.now()-started
  started=0
 }else started=Date.now()
 tick()
}
function tick(){
 const until=restEnd()
 const seconds=Math.ceil((until-Date.now())/1000)
 if(seconds>0)armed=until
 else if(until&&armed===until){
  armed=0
  try{navigator.vibrate?.(250)}catch{}
  try{
   const a=audioContext,o=a.createOscillator(),g=a.createGain()
   o.frequency.value=740
   g.gain.setValueAtTime(.18,a.currentTime)
   g.gain.exponentialRampToValueAtTime(.001,a.currentTime+.45)
   o.connect(g).connect(a.destination)
   o.start();o.stop(a.currentTime+.46)
  }catch{}
 }
 const t=$('#timer')
 if(!t)return
 const resting=seconds>0
 const time=elapsed+(started?Date.now()-started:0)
 t.textContent=resting?'Descanso '+duration(seconds):'Série '+duration(Math.floor(time/1000))
 if(resting)t.previousElementSibling.textContent='Próxima · '+t.previousElementSibling.dataset.counter
 else t.previousElementSibling.textContent=t.previousElementSibling.dataset.counter
 $('#clock').textContent=resting?'Pular descanso':started?'Pausar':elapsed?'Retomar':'Iniciar série'
 $('form button').disabled=resting
 $('#current').classList.toggle('resting',resting)

}
document.addEventListener('visibilitychange',tick)
