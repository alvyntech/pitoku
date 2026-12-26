function planView(){
 let goals=section==='goals',archived=section==='archive',v=locales[p.locale]
 const area=(items,k)=>items.filter(i=>archived?i.archived:!i.archived).map(item=>`<article class="card planitem"><div class="itemtop">
 <div class="inset">${ic(k==='goals'?'target':'hand-helping')}</div><h3 class="fill">${esc(item.title)}</h3>${iconBtn(archived?'restore:'+k+':'+item.id:'planedit:'+k+':'+item.id,archived?'archive-restore':'pencil',archived?'Restaurar':'Editar')}</div>
 ${k==='goals'?item.criterion?`<h4>Como acompanhar</h4><p>${esc(item.criterion)}</p>`:`<div class="openquestion">${pill('Em aberto','wait')}<p>${question}</p></div>`:''}</article>`).join('')
 return `<p class="subtitle">${v.tag} de ${esc(p.nick)} · ${v.place}</p>
 <div class="filters">${[['goals','Metas'],['aids','Apoios'],['archive','Arquivados']].map(([k,val])=>btn('section:'+k,val,'chip','aria-pressed="'+(k===section)+'"')).join('')}</div>
 <div class="split"><div class="stack">
 ${archived?area(p.goals,'goals')+area(p.aids,'aids')||empty('Nada arquivado','Metas e apoios arquivados podem voltar ao plano.'):
 (goals?area(p.goals,'goals'):area(p.aids,'aids'))||empty(goals?'Por onde começar?':'Quais apoios já foram combinados?',goals?'Escolha duas ou três metas importantes para a família.':'Registre cada apoio para acompanhar como foi a semana.')}
 ${!archived?btn('planedit:'+section,ic('plus')+(goals?'Adicionar meta':'Adicionar apoio'),'secondary'):''}</div>
 <div class="sidecards">${weekBox()}<section class="card explainer"><h3>${ic('lightbulb')} ${v.full}</h3><p>Uma meta descreve o que se quer alcançar. Um apoio é algo que ajuda no caminho, como ter mais tempo para uma tarefa.</p>
 ${btn('go:ajuda','Entender as siglas '+ic('arrow-right',16),'textbtn')}</section></div></div>`
}
function weeklyView(){
 let aids=active(p.aids),rs=p.reviews[week]||{}
 const old=p.aids.filter(a=>a.archived&&rs[a.id]!=null)
 return `<section class="card narrow"><div class="weeknav">${iconBtn('week:-1','chevron-left','Semana anterior')}<div><strong>${spanDays(week,day(6,week))} · ${week.slice(0,4)}</strong><small>${week===monday(today())?'Esta semana':'Histórico semanal'}</small></div>
 ${btn('week:1',ic('chevron-right'),'iconbtn','aria-label="Semana seguinte" '+(week===monday(today())?'disabled':''))}</div>
 <h2>Quais apoios aconteceram na escola?</h2><p>Marque o que souber. Cada escolha fica registrada ao tocar.</p>
 ${aids.map(a=>`<div class="review"><h3>${esc(a.title)}</h3><div class="choices">${answers.map((ans,i)=>btn('review:'+a.id+':'+i,ans,'choice','aria-pressed="'+(rs[a.id]===i)+'"')).join('')}</div></div>`).join('')}
 ${old.map(a=>`<p>${esc(a.title)} (arquivado) · ${answers[rs[a.id]]}</p>`).join('')}
 ${!aids.length?btn('addAid',ic('plus')+'Adicionar apoio','secondary'):''}
 <div class="end">${week!==monday(today())?btn('week','Esta semana','textbtn'):''}${btn('go:hoje',ic('check')+'Concluir','primary')}</div></section>`
}
function meetingView(){
 const m=meeting
 return `<p class="subtitle">Escolha o que levar para a conversa com a escola.</p>
 <div class="meeting"><div class="stack"><form id="options" class="card opts">
 <h2>Resumo da reunião</h2>
 <div class="pair">${field('De',`<input type="date" name="start" required max="${today()}" value="${m.start}">`)}${field('Até',`<input type="date" name="end" required max="${today()}" value="${m.end}">`)}</div>
 <div class="formerr" role="alert"></div>
 <h3>O que incluir</h3>
 ${check('good','O que funcionou',true,'disabled')}<small>O resumo sempre começa pelo que ajudou.</small>
 ${Object.entries({days:'Dias na escola',incident:'Incidentes',chat:'Conversas e pendências',aids:'Apoios da semana',goals:'Metas e perguntas',voice:'Voz do jovem · notas compartilhadas'}).map(([k,v])=>check(k,v,m[k])).join('')}
 ${field('Outra pergunta para a escola',`<textarea rows="2" name="extra" maxlength="320" placeholder="Opcional">${esc(m.extra)}</textarea>`)}
 </form>
 ${rowBtn('email','mail','Preparar um e-mail','Rascunho para revisar','card')}</div>
 <div class="stack"><div class="printbar"><h3>Prévia · 1 página</h3>
 <div>${iconBtn('zoom','zoom-in','Ampliar resumo')}${iconBtn('print','printer','Imprimir')}${btn('pdf',ic('download',18)+'Baixar PDF','primary')}</div></div>
 <div id="report"></div><div class="end">${btn('copy',ic('copy',18)+'Copiar texto','textbtn')}${btn('txt',ic('file-text',18)+'Baixar texto','textbtn')}</div>
 <small>Revise antes de compartilhar. Os arquivos baixados ficam fora do diário.</small></div></div>`
}
function refreshReport(){
 const el=$('#options'),error=el.querySelector('.formerr'),f=new FormData(el)
 const m={...meeting}
 for(const k in m)m[k]=typeof m[k]==='boolean'?f.has(k):f.get(k)
 const ok=el.checkValidity()&&m.start<=m.end
 error.textContent=ok?'':'Escolha datas válidas, do início ao fim do período, até hoje.'
 document.querySelectorAll('.meeting button:not([data-act="email"])').forEach(b=>b.disabled=!ok)
 if(!ok){$('#report').replaceChildren();return}
 meeting=m
 const r=summary(p,m),layout=pageLayout(r)
 $('#report').innerHTML=(layout.cut?note('A folha mostra uma seleção. Baixe o texto para ler tudo.'):'')+(layout.printOnly?note('Escolha “Salvar como PDF” na janela de impressão para manter todos os caracteres.'):'')+paperSVG(layout)+'<div class="sr">'+esc(plainReport(r))+'</div>'
}
function voiceView(){
 if(!voiceKey)return `<div class="card narrow voicebox">${stamp('voice',76)}<h2>Um espaço só seu</h2>
 <p>O que ajuda você na escola? Escreva do seu jeito. Cada nota começa privada. Você escolhe se a família pode ler.</p>
 <form data-form="unlock" class="stack">
 ${field(p.vault?'Seu código':'Crie um código de 6 números','<input name="code" inputmode="numeric" type="password" maxlength="6" pattern="[0-9]{6}" autocomplete="off" required placeholder="••••••">')}
 ${p.vault?'':field('Repita o código','<input name="confirm" type="password" autocomplete="off" inputmode="numeric" maxlength="6" pattern="[0-9]{6}" required>')}
 <div class="formerr" role="alert"></div>${submit(p.vault?'Abrir meu espaço':'Criar meu espaço','lock-keyhole')}</form>
 <small>Para jovens de 13 anos ou mais. A família vê a data de cada nota. O espaço se fecha quando você sai. Use um código fictício neste protótipo.</small></div>`
 return `<div class="narrow stack"><div class="sectionhead"><h2>Minhas notas</h2>${btn('lock',ic('lock-keyhole',18)+'Trancar','secondary')}</div>
 <form data-form="voice" class="card stack">
 ${field('O que você quer guardar?',`<textarea name="note" rows="4" maxlength="650" placeholder="Na aula de hoje, me ajudou..." required></textarea>`)}
 ${check('shared','Compartilhar esta nota com a família')}
 <small>Se deixar desmarcado, só você lê. Notas compartilhadas também podem entrar no resumo da reunião.</small>
 <div class="formerr" role="alert"></div>${submit('Guardar nota')}</form>
 ${privateNotes.map(n=>`<section class="card stack"><div class="sectionhead"><b>${labelDay(n.date)}</b>${pill(n.shared?'Compartilhada':'Só eu','',n.shared?'users-round':'lock-keyhole')}</div><p class="bodytext">${esc(n.note)}</p>
 <div class="end">${iconBtn('voiceDel:'+n.id,'trash-2','Excluir minha nota')}${btn('share:'+n.id,n.shared?'Tornar privada':'Compartilhar com a família','secondary')}</div></section>`).join('')}</div>`
}
function settingsView(){
 return `<div class="split"><div class="stack">
 <section class="card menu"><h2>Diário</h2>
 ${rowBtn('profile','user-round','Perfil de '+esc(p.nick),stageLabel(p.grade,p.locale))}
 ${rowBtn('profiles','users-round','Perfis da família',profiles.length+' '+(profiles.length===1?'perfil':'perfis'))}
 ${rowBtn('locale','globe','Localidade da escola',locales[p.locale].place+' · '+locales[p.locale].tag)}
 </section>
 <section class="card menu"><h2>Aparência</h2>
 ${field('Tema',select('theme',[['auto','Automático'],['light','Claro'],['dark','Escuro']],theme))}
 ${check('motion','Animações',motion&&!reduced.matches,reduced.matches?'disabled':'')}
 <small>${reduced.matches?'O dispositivo está configurado para reduzir movimentos.':'O app respeita a preferência de movimento do dispositivo.'} Sem sons e sem notificações.</small></section>
 <section class="card menu"><h2>Dados da família</h2>
 ${rowBtn('backup','download','Baixar cópia cifrada','Todos os perfis desta sessão')}
 ${rowBtn('import','file-down','Abrir uma cópia','Adicionar diários a esta sessão')}
 ${rowBtn('wipe','trash-2','Apagar tudo','','dangertext')}</section></div>
 <div class="stack"><section class="card explainer"><h3>${ic('shield-check')} Protótipo local</h3><p>Use apenas dados fictícios. As alterações ficam na memória desta aba e são perdidas ao recarregar. Nenhum registro é enviado à escola.</p>${btn('privacy','Ver detalhes '+ic('arrow-right',18),'textbtn')}</section>
 ${rowBtn('go:inicio','circle-play','Ver boas-vindas','','card')}
 ${rowBtn('compare','panels-top-left','Comparar telas iniciais','Três propostas para o protótipo','card')}
 </div></div>`
}
function helpView(){
 let v=locales[p.locale]
 return `<div class="split"><div class="stack">
 <section class="card glossary"><div class="sectionhead"><h2>Plano escolar em linguagem simples</h2>${iconBtn('locale','globe','Alterar localidade')}</div>
 <p>${v.place} · ${v.tag}</p>
 ${[[v.plan+' · '+v.full,'O plano reúne metas e apoios para o dia a dia na escola. Peça à equipe uma cópia atualizada.'],[v.aux,v.desc],['Meta','O que o estudante está aprendendo a fazer. Por exemplo, pedir uma pausa.'],['Critério','Como perceber se a meta foi alcançada. Por exemplo, pedir uma pausa em três de cinco oportunidades.'],['Apoio ou acomodação','Um ajuste combinado, como receber orientações por escrito.']].map(([a,b])=>`<h3>${a}</h3><p>${b}</p>`).join('')}</section>
 <section class="card glossary"><h2>Com quem conversar</h2><p>Você pode começar pela equipe da escola. Confira com quem acompanhar o plano.</p><h3>${v.team}</h3>
 ${btn('email',ic('mail',18)+'Rascunhar uma mensagem','secondary')}</section></div>
 <div class="stack"><section class="card glossary"><h2>Fonte oficial</h2><p>${v.org}</p><a class="source" href="${v.url}" target="_blank" rel="noopener noreferrer">${v.url} ${ic('external-link',16)}</a><small>Consultada em 25/12/2026. O link abre na internet.</small></section>
 ${note('O diário organiza observações da família. As informações não substituem orientação da escola, da equipe clínica ou de profissionais do direito.')}
 ${rowBtn('go:inicio','circle-play','Ver boas-vindas','','card')}</div></div>`
}
function profileFields(person){
 const key=person.locale||initial
 return `${field('Apelido',`<input name="nick" required autocomplete="off" maxlength="18" pattern=".*\\S.*" placeholder="Ex.: Léo" value="${esc(person.nick)}">`,'Sem nome completo ou diagnóstico.')}
 ${field('Ano escolar',gradeOptions(person.grade,key))}
 ${field('Localidade da escola',regionOptions(key))}`
}
function welcome(){
 const texts=[
 ['Cada dia conta.','Acompanhe o plano escolar em família. Guarde o que aconteceu e o que ajudou em cada dia.'],
 ['Primeiro, o que funcionou.','Uma frase já basta. O diário reúne os registros em uma página para você conversar com a escola.'],
 ['De quem é o diário?','Basta um apelido e o ano escolar. Você pode mudar a localidade quando quiser.']]
 const [heading,copy]=texts[step]
 return `<main id="main" class="welcome s${step}" tabindex="-1">
 <div class="welTop">${logo()}<div>${iconBtn('motion',motion&&!reduced.matches?'sparkles':'circle-dashed','Alternar animações')}${btn(p?'go:hoje':'example',p?'Voltar ao diário':'Ver exemplo','textbtn')}</div></div>
 <div class="spread"><div class="sceneArea">
 ${landscape(true)}${step===0?'<div class="thoughts" aria-hidden="true">'+['full','good','chat'].map(t=>'<i>'+stamp(t,47)+'</i>').join('')+'</div>':''}${step===1?examplePage():step===2?`<div class="namepage">${stamp('good',52)}<span id="written">${esc(draft.nick||'Meu diário')}</span></div>`:''}
 </div>
 <div class="storyform">
 <div class="steps" aria-label="Etapa ${step+1} de 3">${repeat(3,i=>'<i class="'+(i===step?'now':'')+'"></i>')}</div>
 <h1>${heading}</h1><p>${copy}</p>
 ${step<2?`<div class="storyactions">${btn('step:'+(step+1),(step?'Criar meu diário':'Conhecer o diário')+ic('arrow-right'),'primary stretch')}${step===0?btn('step:2','Pular introdução','textbtn'):btn('step:0',ic('arrow-left',17)+'Voltar','textbtn')}</div>`:
 `<form data-form="start" class="stack">${profileFields(draft)}<div class="end">${iconBtn('step:1','arrow-left','Voltar')}${submit('Abrir diário','arrow-right','primary fill')}</div></form>`}
 <small class="safety">${ic('lock-keyhole',16)} Sem conta. Use dados fictícios nesta aba.</small>
 </div></div></main>`
}

