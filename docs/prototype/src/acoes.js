const eventBy=key=>p.events.find(e=>e.id===key)
const ageDate=d=>`<input type="date" name="date" value="${d}" required max="${today()}">`
const roleList=()=>['Professor(a)',locales[p.locale].team,locales[p.locale].staff,'Direção','Coordenação','Secretaria','Colega A','Outro']
function eventForm(type,e=null){
 const def=e||{},v=types[type],editing=!!e
 const list=(key,vals)=>select(key,[['','Não informado'],...[...new Set([...vals,def[key]].filter(Boolean))].map(v=>[v,v])],def[key]||'')
 const extras={
  full:'',short:field('Horas fora da escola','<input name="hours" type="number" min="0" max="24" step="0.25" inputmode="decimal" placeholder="Ex.: 1,5" value="'+esc(def.hours)+'">'),
  chat:field('Meio da conversa',list('channel',channels)),
  good:active(p.aids).length||def.aid?field('Qual apoio ajudou?',list('aid',active(p.aids).map(a=>a.title))):'',
  incident:'',home:''
 }
 const who=['home','chat','incident','short'].includes(type)?field(type==='home'?'Quem fez o pedido?':'Quem participou?',list('role',roleList())):''
 const subtitle={home:'Motivo informado pela escola',incident:'O que aconteceu?',good:'O que ajudou?',chat:'O que vocês conversaram?'}
 show(editing?'Editar registro':'Novo registro',`<form class="stack" data-form="event" data-id="${def.id||''}" data-type="${type}">
 <div class="sectionhead"><div class="tileicon big" style="--tile:${v.color}">${stamp(type,39)}</div><div><h3>${v.title}</h3><small>${v.hint}</small></div>${!editing?btn('chooser','Trocar','textbtn'):''}</div>
 ${field('Data',ageDate(def.date||currentDate),'Só a data é obrigatória.')}
 ${extras[type]}${who}
 ${field(subtitle[type]||'Observação',`<textarea name="note" maxlength="900" rows="3" placeholder="Uma frase já basta.">${esc(def.note)}</textarea>`,'Use funções, como “direção” ou “colega A”. Evite nomes de outras crianças.')}
 ${type==='chat'?check('pending','Aguardando resposta',def.pending):''}
 <div class="formerr" role="alert"></div>${submit(editing?'Salvar alterações':'Guardar no diário')}</form>`)
}
function detail(e){
 if(!e)return
 if(e.private)return show('Nota privada',`<div class="stack">${note('Só o jovem pode ler esta nota.','lock-keyhole')}${btn('go:voz','Abrir Voz do jovem','primary')}</div>`)
 let voice=e.type==='voice'
 show(eventTitle(e),`<div class="stack"><div class="sectionhead"><div class="tileicon" style="--tile:${types[e.type].color}">${stamp(e.type,30)}</div><div><b>${shortDate(e.date)}</b><small>${numeric(e.date)}</small></div></div>
 ${facts({...e,note:''})?`<p>${esc(facts({...e,note:''}))}</p>`:''}
 <p class="bodytext">${esc(e.note||types[e.type].hint)}</p>
 ${e.type==='chat'?btn('respond:'+e.id,e.pending?ic('check')+'Marcar como respondida':ic('clock')+'Aguardar resposta','secondary'):''}
 ${voice?note('O jovem compartilhou esta nota. Só ele pode mudar quem a vê.','message-circle-heart'):
 `${e.history?.length?rowBtn('history:'+e.id,'history','Histórico de edição',e.history.length+' '+(e.history.length===1?'versão anterior':'versões anteriores')):''}
 <div class="end">${btn('remove:'+e.id,ic('trash-2',18)+'Apagar','textbtn dangertext')}${btn('edit:'+e.id,ic('pencil',18)+'Editar','primary')}</div>`}
 </div>`)
}
function recordChange(e,newEvent){
 const {history,...old}=e
 Object.assign(e,newEvent,{history:[old,...(history||[])]})
}
function addEntry(e){
 const parent=p
 parent.events.unshift(e)
 hide();draw()
 notice('Registro guardado.',()=>{parent.events=parent.events.filter(x=>x.id!==e.id);draw()})
}
function editPlan(k,key){
 const g=k==='goals',a=p[k].find(x=>x.id===key)
 show((a?'Editar ':'Adicionar ')+(g?'meta':'apoio'),`<form data-form="plan" class="stack" data-id="${key||''}" data-kind="${k}">
 ${field(g?'O que queremos alcançar?':'O que ficou combinado?',`<textarea name="title" maxlength="220" rows="2" required placeholder="${g?'Ex.: Iniciar a tarefa com autonomia':'Ex.: Ter um roteiro visual'}">${esc(a?.title)}</textarea>`)}
 ${g?field('Como saber se a meta foi alcançada?',`<textarea name="criterion" maxlength="220" rows="2" placeholder="Ex.: Em 3 de 5 atividades da semana">${esc(a?.criterion)}</textarea>`,'Pode deixar em branco. A meta fica em aberto e entra como pergunta na reunião.')+note(question,'message-circle-more'):''}
 <div class="formerr" role="alert"></div><div class="end">${a?btn('archive:'+k+':'+key,ic('archive',18)+'Arquivar','textbtn'):''}${submit('Salvar '+(g?'meta':'apoio'))}</div></form>`)
}
function preferences(){
 show('Localidade da escola',`<div class="stack"><p>Escolha os termos usados pela escola. A interface continua em português.</p>
 <div>${Object.entries(locales).map(([k,v])=>rowBtn('region:'+k,k===p.locale?'check':'map-pin',v.place,v.tag,k===p.locale?'selected':'')).join('')}</div></div>`)
}
function people(){
 show('Perfis da família',`<div class="stack"><div>${profiles.map(a=>btn('switch:'+a.id,face(a)+'<span class="fill"><strong>'+esc(a.nick)+'</strong><small>'+stageLabel(a.grade,a.locale)+' · '+locales[a.locale].place+'</small></span>'+ic(a===p?'circle-check':'chevron-right'),'row'+(p===a?' selected':''))).join('')}</div>
 ${btn('profile',ic('pencil',18)+'Editar perfil atual','secondary')}${btn('create',ic('plus')+'Adicionar perfil','primary')}</div>`)
}
function switchProfile(a){
 lockVoice();clearToast();p=a;meeting=meetingDefaults();section='goals';filter='all';query='';week=monday(today());currentDate=today();step=0;draft={}
 go('hoje')
}
function templateMail(){
 const txt='Olá, tudo bem?\n\nQueria confirmar o que combinamos sobre os apoios em sala. Pelo que entendi, '+(active(p.aids)[0]?'podemos contar com '+active(p.aids)[0].title[0].toLowerCase()+active(p.aids)[0].title.slice(1)+'.':'ficou combinado que [descreva o apoio].')+' É isso mesmo?\n\nPodem me orientar sobre como acompanhar isso em casa e quando podemos conversar de novo?\n\nObrigada!'
 show('Confirmar um combinado',`<div class="stack">${field('Rascunho para revisar','<textarea rows="11" id="mailtxt">'+esc(txt)+'</textarea>')}<small>Nenhuma mensagem será enviada pelo diário.</small>${btn('copyemail',ic('copy',18)+'Copiar mensagem','primary')}</div>`)
}
function download(name,data,mime){
 const url=URL.createObjectURL(new Blob([data],{type:mime}))
 const link=document.createElement('a');link.href=url;link.download=name;document.body.append(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
async function copyText(s){
 try{ await navigator.clipboard.writeText(s);hide();notice('Texto copiado.') }
 catch{show('Copiar manualmente',field('Selecione e copie o texto','<textarea rows="12" id="manual" readonly>'+esc(s)+'</textarea>'));$('#manual').select()}
}
function voiceGuard(){lockVoice();if(route==='voz')draw()}
function lockVoice(){voiceKey=null;privateNotes=[]}
function resetAll(){
 hide();lockVoice();clearToast();profiles=[];p=null;meeting=meetingDefaults();step=0;draft={locale:initial};filter='all';query='';section='goals';currentDate=today();week=monday(today());theme='auto';motion=true
 try{history.replaceState(null,'','#novo')}catch{location.hash='novo'}
 draw(true)
}
function act(key,x,y){
 const e=p&&eventBy(x)
 if(key==='go'){if(x==='inicio')step=0;go(x);return}
 if(key==='close')return hide()
 if(key==='menu')return show(brand,`<div>${['inicio','ajuda','ajustes'].map(k=>rowBtn('go:'+k,views[k][1],views[k][0])).join('')}${rowBtn('mode',dark()?'sun':'moon',dark()?'Tema claro':'Tema escuro')}${rowBtn('privacy','shield-check','Privacidade')}</div>`)
 if(key==='mode'){theme=dark()?'light':'dark';hide();skin();const b=$('[data-act="mode"]');if(b){b.innerHTML=ic(dark()?'sun':'moon');b.title=dark()?'Usar tema claro':'Usar tema escuro';b.setAttribute('aria-label',b.title)}return}
 if(key==='motion'){motion=!motion;skin();const trigger=$('[data-act="motion"]');trigger.innerHTML=ic(motion&&!reduced.matches?'sparkles':'circle-dashed');trigger.setAttribute('aria-pressed',String(motion&&!reduced.matches));notice(reduced.matches?'Movimentos reduzidos pelo sistema.':motion?'Animações ativadas.':'Movimentos reduzidos.');return}
 if(key==='step'){step=Number(x);draw(true);return}
 if(key==='example'){const a=example(initial);profiles.push(a);switchProfile(a);return}
 if(key==='compare'||key==='variant'){
  const n='ABC'.indexOf(params.get('variant'))
  if(x==='0')params.delete('variant')
  else params.set('variant',key==='compare'?'A':'ABC'[(n+Number(x)+3)%3])
  try{history.replaceState(null,'','?'+params+'#hoje')}catch{location.hash='hoje'}draw(true);return
 }
 if(key==='privacy')return show('Só neste dispositivo',`<div class="stack">${note('Este protótipo usa a memória da aba. Recarregar ou fechar descarta as alterações.','shield-check')}<p>A escola não recebe os registros. Não há login, rastreamento ou sincronização. Use dados fictícios, inclusive nos códigos de acesso.</p><p>Você pode guardar uma cópia cifrada. O PDF e o texto da reunião são legíveis por quem tiver os arquivos.</p>${btn('go:ajustes','Gerenciar meus dados','primary')}</div>`)
 if(key==='profiles')return people()
 if(key==='profile'||key==='create')return show(key==='create'?'Novo perfil':'Editar perfil',`<form data-form="${key}" class="stack">${profileFields(key==='create'?{locale:p.locale}:p)}${submit('Salvar perfil')}</form>`)
 if(key==='switch')return switchProfile(profiles.find(a=>a.id===x))
 if(key==='locale')return preferences()
 if(key==='region'){p.locale=x;hide();draw();notice('Localidade alterada.');return}
 if(key==='date')return show('Data do registro',`<form data-form="date" class="stack">${field('Escolha um dia',ageDate(currentDate))}<div class="end">${btn('today','Hoje','textbtn')}${submit('Usar esta data')}</div></form>`)
 if(key==='today'){currentDate=today();hide();draw();return}
 if(key==='chooser')return show('O que aconteceu?',`<div class="stack">${field('Data',ageDate(currentDate).replace('<input','<input id="when"'))}${quick()}</div>`)
 if(key==='new'){
  if($('#when')){if(!$('#when').reportValidity())return;currentDate=$('#when').value}
  if(x==='full'){
   const last=p.events.find(a=>a.type==='full'&&a.date===currentDate)
   if(last)return detail(last)
   return addEntry({type:x,note:'',id:id(),date:currentDate,history:[]})
  }
  return eventForm(x)
 }
 if(key==='detail')return detail(e)
 if(key==='edit')return eventForm(e.type,e)
 if(key==='history')return show('Histórico de edição',`<div class="stack">${e.history.map(a=>`<div class="history"><small>${numeric(a.date)} · ${eventTitle(a)}${a.type==='chat'?(a.pending?' · Aguardando resposta':' · Respondida'):''}</small>${esc(facts(a)||types[a.type].hint)}</div>`).join('')}</div>`,'','detail:'+x)
 if(key==='respond'){recordChange(e,{pending:!e.pending});hide();draw();notice(e.pending?'Marcada como pendente.':'Conversa respondida.');return}
 if(key==='remove'&&e.type!=='voice'){
  const person=p,idx=person.events.indexOf(e)
  person.events.splice(idx,1);hide();draw()
  notice('Registro apagado.',()=>{person.events.splice(idx,0,e);draw()});return
 }
 if(key==='undo'){const f=undoAction;clearToast();f?.();notice('Alteração desfeita.');return}
 if(key==='dismiss')return clearToast()
 if(key==='filter'||key==='clear'){filter=x||'all';if(!x)query='';draw();return}
 if(key==='section'){section=x;draw();return}
 if(key==='planedit')return editPlan(x,y)
 if(key==='addAid')return editPlan('aids')
 if(key==='restore'||key==='archive'){const item=p[x].find(a=>a.id===y);item.archived=key==='archive';hide();draw();notice(item.archived?'Item arquivado.':'Item restaurado.',()=>{item.archived=!item.archived;draw()});return}
 if(key==='week'){week=x?day(Number(x)*7,week):monday(today());go('semana');return}
 if(key==='review'){
  const marks=p.reviews[week]??={}
  if(marks[x]===Number(y))delete marks[x];else marks[x]=Number(y)
  const el=$('[data-act="review:'+x+':'+y+'"]')
  el.closest('.choices').querySelectorAll('button').forEach((a,i)=>a.setAttribute('aria-pressed',String(i===marks[x])))
  return
 }
 if(key==='email')return templateMail()
 if(key==='copyemail')return copyText($('#mailtxt').value)
 if(['zoom','pdf','copy','txt','print'].includes(key)){
  let r=summary(p,meeting),layout=pageLayout(r)
  if(key==='zoom')return show('Resumo da reunião',paperSVG(layout),'big')
  if(key==='copy')return copyText(plainReport(r))
  if(key==='print'||key==='pdf'&&layout.printOnly)return window.print()
  return key==='pdf'?download('reuniao-'+today()+'.pdf',makePDF(layout),'application/pdf'):download('reuniao-'+today()+'.txt',plainReport(r),'text/plain;charset=utf-8')
 }
 if(key==='wipe')return show('Apagar todos os diários?',`<div class="stack"><p>Todos os perfis, planos, revisões e notas desta sessão serão apagados, inclusive as notas privadas. Arquivos já baixados continuam no dispositivo.</p>${btn('close','Cancelar','secondary')}${btn('wipe2','Continuar','danger')}</div>`)
 if(key==='wipe2')return show('Confirmar exclusão',`<div class="stack">${note('Não será possível desfazer esta ação.','triangle-alert','warn')}${btn('close','Manter dados','secondary')}${btn('erase','Apagar tudo agora','danger')}</div>`)
 if(key==='erase')return resetAll()
 if(key==='lock')return voiceGuard()
 if(key==='share'||key==='voiceDel')return editVoice(x,key==='share')
 if(key==='backup'||key==='import')return backupForm(key)
}


// Cópias portáteis deste protótipo. Não há chaves persistidas no navegador.
const as64=a=>Array.from(new Uint8Array(a)).reduce((s,n)=>s+String.fromCharCode(n),'')
const from64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
const salt=()=>btoa(as64(crypto.getRandomValues(new Uint8Array(16))))
async function derive(secret,s){
 const pb=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),'PBKDF2',false,['deriveKey'])
 return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:from64(s),iterations:600000},pb,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
async function seal(data,key,s){
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(data)))
 return {v:1,salt:s,iv:btoa(as64(iv)),data:btoa(as64(bytes))}
}
async function openSeal(data,key){
 const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:from64(data.iv)},key,from64(data.data))
 return JSON.parse(new TextDecoder().decode(bytes))
}
function backupForm(action){
 const read=action==='import'
 show(read?'Abrir uma cópia':'Cópia da família',`<form data-form="${action}" class="stack">
 ${read?field('Arquivo do diário','<input type="file" name="file" accept=".pitoku,.json" required>','A cópia abre como novos perfis. Os atuais permanecem disponíveis.'):'<p>O arquivo inclui os diários e históricos desta sessão. As notas privadas mantêm o código do jovem.</p>'}
 ${field(read?'Senha da cópia':'Crie uma senha para a cópia','<input type="password" name="password" minlength="10" required autocomplete="off">','Use ao menos 10 caracteres. Não há recuperação de senha.')}
 ${read?'':field('Repita a senha','<input type="password" name="confirm" required autocomplete="off">')}
 <div class="formerr" role="alert"></div>${submit(read?'Abrir diários':'Baixar cópia',read?'lock-keyhole-open':'download')}</form>`)
}
async function saveVoice(notes){
 const person=p,key=voiceKey,box=await seal(notes,key,p.vault.salt)
 if(key!==voiceKey||p!==person)return
 const olds=new Set(privateNotes.map(n=>n.id))
 p.vault=box
 p.events=[...notes.map(n=>({id:n.id,date:n.date,type:'voice',shared:n.shared,private:!n.shared,note:n.shared?n.note:'',history:[]})),...p.events.filter(e=>!olds.has(e.id))]
 privateNotes=notes;draw()
}
async function editVoice(k,share){
 if(!voiceKey)return
 const notes=share?privateNotes.map(n=>n.id===k?{...n,shared:!n.shared}:n):privateNotes.filter(n=>n.id!==k)
 if(!share&&!$('#confirmVoice'))return show('Apagar a sua nota?',`<div id="confirmVoice" class="stack"><p>Ela também sairá da linha do tempo. Os arquivos que já foram baixados não mudam.</p>${btn('close','Cancelar','secondary')}${btn('voiceDel:'+k,'Apagar minha nota','danger')}</div>`)
 hide();await saveVoice(notes)
}
function validProfiles(data){
 if(!Array.isArray(data)||!data.length)return false
 const ok=s=>typeof s==='string'&&/^[a-zA-Z0-9.-]{1,60}$/.test(s)
 return data.every(a=>typeof a.nick==='string'&&a.nick.length<=18&&Number.isInteger(a.grade)&&!!stages[a.grade]&&Object.hasOwn(locales,a.locale)&&[a.goals,a.aids,a.events].every(xs=>Array.isArray(xs)&&xs.every(o=>ok(o.id)))&&a.events.every(e=>Object.hasOwn(types,e.type)&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)&&Array.isArray(e.history)&&e.history.every(h=>ok(h.id)&&Object.hasOwn(types,h.type)&&/^\d{4}-\d{2}-\d{2}$/.test(h.date)))&&a.reviews&&typeof a.reviews==='object')
}
async function submitForm(form){
 const {form:action,id:key,type,kind}=form.dataset
 const data=new FormData(form),val=k=>String(data.get(k)||'').trim()
 const error=s=>{form.querySelector('.formerr').textContent=s}
 const person=p
 if(['start','profile','create'].includes(action)){
  const nick=val('nick'),grade=Number(val('grade')),locale=val('locale')
  if(!nick)return form.elements.nick.focus()
  if(action==='profile'){Object.assign(p,{nick,grade,locale});hide();draw();notice('Perfil atualizado.');return}
  const a=blank(nick,grade,locale);profiles.push(a);homeShown=false;switchProfile(a);return
 }
 if(action==='date'){currentDate=val('date');hide();draw();return}
 if(action==='event'){
  const fields={type,date:val('date'),note:val('note'),hours:val('hours'),role:val('role'),channel:val('channel'),pending:data.has('pending'),aid:val('aid')}
  if(key){
   if(type==='full'&&p.events.some(a=>a.type==='full'&&a.date===fields.date&&a.id!==key))return error('Esse dia já foi registrado como completo.')
   recordChange(eventBy(key),fields);hide();draw();notice('Alterações guardadas.');return
  }
  return addEntry({id:id(),history:[],...fields})
 }
 if(action==='plan'){
  if(!val('title'))return error('Escreva uma frase para continuar.')
  const obj={title:val('title'),criterion:val('criterion')}
  if(key)Object.assign(p[kind].find(o=>o.id===key),obj)
  else p[kind].push({id:id(),...obj})
  hide();draw();notice(kind==='goals'?'Meta salva.':'Apoio salvo.');return
 }
 if(!crypto.subtle)return error('Abra o protótipo em um navegador com Web Crypto para usar esta função.')
 const button=form.querySelector('[type=submit]');button.disabled=true
 try{
  if(action==='unlock'){
   const code=val('code')
   if(!p.vault&&code!==val('confirm'))return error('Os códigos precisam ser iguais.')
   const s=p.vault?.salt||salt(),k=await derive(code,s)
   if(person!==p||!form.isConnected)return
   const ns=p.vault?await openSeal(p.vault,k):p.events.filter(e=>e.type==='voice').map(e=>({id:e.id,note:e.note,shared:true,date:e.date}))
   const vault=p.vault||await seal(ns,k,s)
   if(person!==p||!form.isConnected)return
   p.vault=vault;voiceKey=k;privateNotes=ns;draw();return
  }
  if(action==='voice'){
   if(!val('note'))return error('Escreva algo para guardar.')
   await saveVoice([{id:id(),note:val('note'),shared:data.has('shared'),date:today()},...privateNotes]);return
  }
  const password=data.get('password')
  if(action==='backup'){
   if(password!==data.get('confirm'))return error('As senhas precisam ser iguais.')
   const s=salt(),k=await derive(password,s),pack=await seal(profiles,k,s)
   if(!form.isConnected)return
   download('diarios-'+today()+'.pitoku',JSON.stringify(pack),'application/octet-stream')
   hide();notice('Cópia cifrada preparada.');return
  }
  if(action==='import'){
   const file=data.get('file')
   const obj=JSON.parse(await file.text())
   const people=await openSeal(obj,await derive(password,obj.salt))
   if(!validProfiles(people))return error('Este arquivo não é uma cópia válida.')
   if(!form.isConnected)return
   people.forEach(a=>{a.id=id();profiles.push(a)})
   switchProfile(people[0]);return
  }
 }catch{error(action==='unlock'?'Confira seu código e tente de novo.':action==='import'?'Confira a senha e o arquivo escolhido.':'Não foi possível concluir neste navegador.')}
 finally{button.disabled=false}
}
document.addEventListener('submit',ev=>{ev.preventDefault();if(ev.target.dataset.form)submitForm(ev.target)})
document.addEventListener('click',ev=>{
 const trigger=ev.target.closest('[data-act]')
 if(trigger)act(...trigger.dataset.act.split(':'))
})
document.addEventListener('input',ev=>{
 const a=ev.target
 if(a.id==='query'){query=a.value;$('#entries').innerHTML=journalList()}
 if(a.form?.id==='options')refreshReport()
 if(a.form?.dataset.form==='start'){
  draft=Object.fromEntries(new FormData(a.form))
  const label=$('#written')
  label.textContent=draft.nick.trim()||'Meu diário'
  if(a.name==='nick'&&motion&&!reduced.matches&&label.animate){
   label.animate([{translate:'0 2px',opacity:.8},{translate:'0',opacity:1}],{duration:125,easing:'ease-out'})
  }
 }
})
document.addEventListener('change',ev=>{
 const a=ev.target
 if(a.name==='locale'&&a.form?.elements.grade){let g=a.form.elements.grade;g.outerHTML=gradeOptions(g.value,a.value)}
 if(a.name==='theme'){theme=a.value;draw()}
 if(a.name==='motion'){motion=a.checked;skin()}
})
document.addEventListener('keydown',e=>{
 if(route==='hoje'&&params.has('variant')&&!$('#popup').open&&['ArrowLeft','ArrowRight'].includes(e.key)&&!e.target.matches('input,textarea,select,[contenteditable]')){
 e.preventDefault();act('variant',e.key==='ArrowLeft'?'-1':'1')}
})
$('#popup').addEventListener('cancel',e=>{e.preventDefault();hide()})
$('#popup').addEventListener('click',e=>{if(e.target===e.currentTarget){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)hide()}})
addEventListener('hashchange',()=>draw(true))
document.addEventListener('visibilitychange',()=>{if(document.hidden&&voiceKey)voiceGuard()})
media.addEventListener('change',()=>draw())
reduced.addEventListener('change',()=>{skin();if(route==='ajustes')draw()})
skin()
$('#drawings').innerHTML=gallery()
draw()

