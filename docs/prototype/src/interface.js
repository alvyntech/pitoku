const $=q=>document.querySelector(q)
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const ic=(name,n=21)=>`<svg class="ic" width="${n}" height="${n}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.85" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${symbols[name]||''}</svg>`
const btn=(a,t,cl='',props='')=>`<button type="button" data-act="${esc(a)}" class="${cl}" ${props}>${t}</button>`
const iconBtn=(a,i,t,cl='')=>btn(a,ic(i),cl+' iconbtn',`aria-label="${esc(t)}" title="${esc(t)}"`)
const rowBtn=(act,icon,text,detail='',cl='')=>btn(act,`${ic(icon)}<span class="fill"><strong>${text}</strong>${detail?`<small>${detail}</small>`:''}</span>${ic('chevron-right',18)}`,'row '+cl)
const submit=(text,icon='check',cl='primary')=>`<button type="submit" class="${cl}">${icon?ic(icon,19):''}${text}</button>`
const select=(name,list,val,props='')=>`<select name="${name}" ${props}>${list.map(([k,v])=>`<option value="${esc(k)}" ${String(k)===String(val)?'selected':''}>${esc(v)}</option>`).join('')}</select>`
const field=(label,html,tip='')=>`<label class="field"><span>${label}</span>${html}${tip?`<small>${tip}</small>`:''}</label>`
const check=(name,label,checked=false,props='')=>`<label class="tick"><input type="checkbox" name="${name}" ${checked?'checked':''} ${props}><span>${label}</span></label>`
const pill=(text,kind='',i)=>`<span class="pill ${kind}">${i?ic(i,14):''}${text}</span>`
const note=(text,i='info',cl='')=>`<div class="note ${cl}">${ic(i,18)}<span>${text}</span></div>`
const empty=(title,copy,art='good',action='')=>`<div class="empty">${stamp(art,60)}<h3>${title}</h3><p>${copy}</p>${action}</div>`
const gradeOptions=(grade,key)=>select('grade',[['','Selecione'],...stages.map((_,i)=>[i,stageLabel(i,key)])],grade,'required')
const regionOptions=region=>select('locale',Object.entries(locales).map(([k,v])=>[k,v.place+' · '+v.tag]),region)
const regionNames={'br':'Brasil','on':'Ontário','bc':'Colúmbia Britânica','sk':'Saskatchewan','qc':'Québec'}
const shortDate=s=>fmt(s,{weekday:'long',day:'numeric',month:'long'}).replace(/^./,l=>l.toUpperCase())
const params=new URLSearchParams(location.search)
const chosen=optionsNames[Number(params.get('nome'))-1]||optionsNames[0]
const brand=chosen[0]
const initial=params.get('local') in locales && Object.hasOwn(locales,params.get('local'))?params.get('local'):chosen[4]
const logo=()=>`<div class="logo ${brand.length>7?'wide':''}"><img src="${assets.logo}" alt="">${brand}</div>`
const face=(person=p)=>person.photo?avatar():`<span class="avatar initial">${esc([...person.nick][0].toUpperCase())}</span>`
const views={
 hoje:['Hoje','house'],diario:['Diário','book-open'],plano:['Plano escolar','target'],reuniao:['Reunião','file-text'],voz:['Voz do jovem','message-circle-heart'],
 ajuda:['Ajuda','circle-question-mark'],ajustes:['Ajustes','settings'],semana:['Apoios da semana','list-checks'],inicio:['Boas-vindas','circle-play']
}
let homeShown=false
let noExample=location.hash==='#novo'||(location.pathname.endsWith('onboarding.html')&&!location.hash)
let profiles=noExample?[]:[example(initial)], p=profiles[0], route='hoje', currentDate=today(), week=monday(today())
let theme='auto',motion=true,filter='all',query='',section='goals',meeting=meetingDefaults(),step=0,draft={},undoAction,toastTime,voiceKey=null,privateNotes=[],focusBack=null
const media=matchMedia('(prefers-color-scheme: dark)')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const dark=()=>theme==='dark'||(theme==='auto'&&media.matches)
function skin(){
 document.documentElement.dataset.theme=dark()?'dark':'light'
 document.documentElement.dataset.motion=!motion||reduced.matches?'off':'on'
}
function go(to){
 hide()
 if(location.hash==='#'+to)draw(true)
 else location.hash=to
}
const tags=['hoje','diario','plano','reuniao','voz']
function navMenu(){
 return tags.map(k=>btn('go:'+k,ic(views[k][1],22)+'<span>'+views[k][0]+'</span>','navitem '+((route==='semana'?'plano':route)===k?'active':''),(route===k?'aria-current="page"':'')+' title="'+views[k][0]+'"')).join('')
}
function navigation(){
 return `<aside>${logo()}<button type="button" data-act="profiles" class="profile">${face()}<span class="fill"><b>${esc(p.nick)}</b><small>${stageLabel(p.grade,p.locale)} · ${locales[p.locale].plan}</small></span>${ic('chevrons-up-down',17)}</button>
 <nav aria-label="Principal">${navMenu()}</nav><div class="spacer"></div>
 <div class="links">${['inicio','ajuda','ajustes'].map(k=>btn('go:'+k,ic(views[k][1],21)+views[k][0],'navitem '+(route===k?'active':''),'title="'+views[k][0]+'"')).join('')}</div>
 <div class="signature"><img src="${assets.alvyn}" alt="Alvyn Tech"></div></aside>
 <div class="topmobile">${btn('menu',ic('menu',24),'iconbtn','aria-label="Menu"')}${logo()}${btn('profiles',face(),'iconbtn','aria-label="Perfis"')}</div>
 <nav class="tabbar" aria-label="Principal">${navMenu()}</nav>`
}
function topbar(){
 let home=route==='hoje'
 let title=home&&currentDate!==today()?labelDay(currentDate):views[route][0]
 return `<header class="topbar"><div class="titleline">${route==='semana'?iconBtn('go:plano','arrow-left','Voltar ao plano'):''}<h1>${title}</h1>
 ${home?btn('date',ic('calendar-days',18)+shortDate(currentDate)+ic('chevron-down',16),'datebutton'):''}</div>
 <div class="tools">${btn('privacy',ic('shield-check',18)+'<span>Só neste dispositivo</span>','privacy')}${iconBtn('mode',dark()?'sun':'moon',dark()?'Usar tema claro':'Usar tema escuro','bubble')}</div></header>`
}
function draw(reset=false){
 const name=location.hash.slice(1)
 const next=!p||name==='novo'?'inicio':Object.hasOwn(views,name)?name:'hoje'
 if(route==='voz'&&next!=='voz')lockVoice()
 if(route!=='inicio'&&next==='inicio'){step=0;draft={locale:p?.locale||initial}}
 if(route!==next)clearToast()
 route=next
 if($('#popup').open)hide()
 skin()
 document.title=brand+' · '+views[route][0]+' · Protótipo'
 const content={hoje:homeView,diario:journalView,plano:planView,semana:weeklyView,reuniao:meetingView,voz:voiceView,ajustes:settingsView,ajuda:helpView}
 $('#app').innerHTML= route==='inicio'?welcome():navigation()+'<main id="main" class="'+route+'" tabindex="-1">'+topbar()+'<div class="page">'+content[route]()+'</div></main>'
 if(reset){window.scrollTo({top:0});$('#main')?.focus({preventScroll:true})}
 if(route==='reuniao')refreshReport()
 if(route==='hoje'){
  $('#main').classList.toggle('returning',homeShown)
  homeShown=true
  variants()
 }
}
function show(title,body,cl='',back=''){
 const pop=$('#popup')
 if(!pop.open){focusBack=document.activeElement;document.body.classList.add('hasmodal')}
 pop.className=cl
 pop.innerHTML=`<div class="modalhead">${back?iconBtn(back,'arrow-left','Voltar'):''}<h2 id="dialog-title">${title}</h2>${iconBtn('close','x','Fechar')}</div><div class="modalbody">${body}</div>`
 if(!pop.open)pop.showModal()
 pop.scrollTop=0
 pop.querySelector('[data-focus]')?.focus()
}
function hide(){
 const d=$('#popup')
 if(!d.open)return
 d.close()
 d.replaceChildren()
 document.body.classList.remove('hasmodal')
 if(focusBack?.isConnected)focusBack.focus({preventScroll:true})
 focusBack=null
}
function clearToast(){clearTimeout(toastTime);$('#toast').hidden=true;$('#toast').replaceChildren();undoAction=null}
function notice(s,undo=null){
 clearToast()
 undoAction=undo
 $('#toast').innerHTML=ic('circle-check',22)+'<span>'+esc(s)+'</span>'+(undo?btn('undo','Desfazer','textbtn'):'')+iconBtn('dismiss','x','Fechar aviso')
 $('#toast').hidden=false
 if(!undo)toastTime=setTimeout(clearToast,3800)
}
const typesList=()=>Object.keys(types).filter(k=>k!=='voice')
const quick=()=>`<div class="quick">${typesList().map(k=>btn('new:'+k,stamp(k,49)+'<span>'+types[k].name+'</span>','tile t-'+k,`title="${types[k].hint}" aria-label="${types[k].title}" style="--tile:${types[k].color}"`)).join('')}</div>`
function entryRow(e){
 const status=e.pending?pill('Aguardando resposta','wait','clock-3'):e.type==='chat'?pill('Respondida','positive','check'):''
 return btn('detail:'+e.id,`<span class="tileicon" style="--tile:${types[e.type].color}">${e.private?ic('lock-keyhole'):stamp(e.type,29)}</span>
 <span class="info fill"><span class="line"><b>${eventTitle(e)}</b><time datetime="${e.date}">${labelDay(e.date)}</time></span>
 <span class="preview">${esc(e.private?'Só o jovem pode abrir esta nota.':e.note||facts(e)||types[e.type].hint)}</span>
 ${status}</span>${ic('chevron-right',18)}`,'entry')
}
function recent(){
 return `<section class="card recent"><div class="sectionhead"><h2>Últimos registros</h2>${btn('go:diario','Ver diário '+ic('arrow-right',17),'textbtn')}</div>
 ${sorted(p).slice(0,3).map(entryRow).join('')||empty('O diário está pronto','Escolha um momento acima para começar.','good')}</section>`
}
function weekBox(){
 const aids=active(p.aids),w=monday(today()),n=aids.filter(a=>p.reviews[w]?.[a.id]!=null).length
 return `<section class="card weekly"><div class="sectionhead"><span class="inset">${ic('list-checks',23)}</span><div><h2>Apoios da semana</h2><small>${spanDays(w,day(6,w))}</small></div></div>
 ${aids.length?`<div class="metric"><span><b>${n} de ${aids.length}</b> ${aids.length===1?'apoio revisado':'apoios revisados'}</span><span>${Math.round(n/aids.length*100)}%</span></div>
 <div class="meter" aria-hidden="true"><i style="width:${100*n/aids.length}%"></i></div>
 ${btn('week',(n===aids.length?'Ver revisão':'Revisar apoios')+' '+ic('arrow-right',18),'primary stretch')}`:`<p>Quais apoios a escola combinou com a família?</p>${btn('addAid','Adicionar apoio '+ic('plus',18),'primary stretch')}`}
 </section>`
}
function prepBox(){
 return btn('go:reuniao',`${stamp('report',57)}<span class="fill"><b>Preparar reunião</b><small>Resumo em uma página</small></span>${ic('chevron-right',20)}`,'prep')
}
function homeView(){
 const title=`Como foi o dia de <em>${esc(p.nick)}?</em>`
 const hero=`<section class="hero"><div class="cover"><div class="intro"><h2>${title}</h2><p>Escolha o que você quer registrar.</p></div>${landscape()}</div>${quick()}</section>`
 const variant=params.get('variant')
 if(variant==='B')return `<div class="focusday"><div>${hero}</div><div class="sidecards">${weekBox()}${prepBox()}</div></div>${recent()}`
 if(variant==='C')return `<section class="feedhead"><h2>Diário de ${esc(p.nick)}</h2>${btn('chooser',ic('plus')+' Novo registro','primary')}</section><div class="dashgrid"><section class="card">${sorted(p).map(entryRow).join('')||empty('Primeira página','Adicione seu primeiro registro.')}</section><div class="sidecards">${weekBox()}${prepBox()}</div></div>`
 return hero+`<div class="dashgrid">${recent()}<div class="sidecards">${weekBox()}${prepBox()}</div></div>`
}
function variants(){
 if(!params.has('variant'))return
 const v=params.get('variant')
 $('#main').insertAdjacentHTML('beforeend',`<div class="variants">${iconBtn('variant:-1','chevron-left','Anterior')}<span>${({A:'A · Hoje',B:'B · Registro',C:'C · Histórico'})[v]||'A · Hoje'}</span>${iconBtn('variant:1','chevron-right','Próxima')}${iconBtn('variant:0','x','Fechar comparação')}</div>`)
}
function journalView(){
 return `<div class="searchline"><label class="search">${ic('search')}<input type="search" id="query" placeholder="Buscar no diário" aria-label="Buscar no diário" value="${esc(query)}"></label>${btn('chooser',ic('plus')+'Novo registro','primary')}</div>
 <div class="filters">${[['all','Todos'],['pending','Aguardando resposta'],...Object.entries(types).map(([k,val])=>[k,val.name])].map(([k,v])=>btn('filter:'+k,v,'chip','aria-pressed="'+(filter===k)+'"')).join('')}</div>
 <div id="entries">${journalList()}</div>`
}
const simple=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
function journalList(){
 let prev=''
 const es=sorted(p).filter(e=>(filter==='all'||e.type===filter||filter==='pending'&&e.pending)&&simple(eventTitle(e)+' '+facts(e)+' '+numeric(e.date)).includes(simple(query.trim())))
 return es.map(e=>{
  const title=prev!==e.date?`<h3 class="datehead">${shortDate(e.date)} · ${e.date.slice(0,4)}</h3>`:''
  prev=e.date
  return title+'<div class="card journal-row">'+entryRow(e)+'</div>'
 }).join('')||empty('Nenhum registro aqui',query||filter!=='all'?'Experimente outra busca ou outro filtro.':'Que tal começar com algo que ajudou?','good',query||filter!=='all'?btn('clear','Limpar filtros','secondary'):'')
}

