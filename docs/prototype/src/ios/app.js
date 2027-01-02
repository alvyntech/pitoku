// Protótipo descartável: tudo fica na memória da aba. `assets` vem do build.mjs, e os dados, de data.js.
const $ = (selector, root = document) => root.querySelector(selector)
const esc = (text) => String(text).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';')

const ICONS = {
  house: '<path d="M3.5 11 12 4l8.5 7v8.2a1 1 0 0 1-1 1H15v-6H9v6H4.5a1 1 0 0 1-1-1z" fill="currentColor"/>',
  book: '<path d="M11.2 6.2C9.3 4.9 6.6 4.5 3.6 4.7a.8.8 0 0 0-.8.8v12.2c0 .5.4.8.9.8 2.9-.1 5.5.3 7.5 1.5zM12.8 6.2c1.9-1.3 4.6-1.7 7.6-1.5a.8.8 0 0 1 .8.8v12.2c0 .5-.4.8-.9.8-2.900-.1-5.500.3-7.500 1.500z" fill="currentColor" stroke="none"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
  doc: '<path fill-rule="evenodd" d="M6.5 3h7l5 5v12a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM8.5 12h7v1.5h-7zm0 3.5h7V17h-7z" fill="currentColor" stroke="none"/>',
  gear: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="6.8"/><path d="M12 2.8v2.4M12 18.8v2.4M2.800 12h2.400M18.800 12h2.400M5.500 5.500l1.700 1.700M16.800 16.800l1.700 1.700M18.500 5.500l-1.700 1.700M7.200 16.800l-1.700 1.700"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  filter: '<path d="M4 7h16M7 12h10M10 17h4"/>',
  share: '<path d="M12 15V3.5M8 7l4-3.8L16 7M7 11H5.5v9.5h13V11H17"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  left: '<path d="M15 5l-7 7 7 7"/>',
  right: '<path d="M9 5l7 7-7 7"/>',
  check: '<path d="M5 12.5l4.500 4.500L19 7.500"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M18.400 5.600 17 7M7 17l-1.400 1.400"/>',
  motion: '<path d="M3 8h11M3 12h8M3 16h11"/><circle cx="18" cy="12" r="3"/>',
  save: '<path d="M12 4v10M8 10.5l4 4 4-4M4.500 16v3.500h15V16"/>',
  restore: '<path d="M12 14.5v-10M8 8l4-4 4 4M4.500 16v3.500h15V16"/>',
  help: '<circle cx="12" cy="12" r="8.8"/><path d="M9.500 9.700a2.500 2.500 0 1 1 3.500 2.300c-.7.300-1 .8-1 1.600M12 16.400v.1"/>',
  info: '<circle cx="12" cy="12" r="8.8"/><path d="M12 11v5.500M12 7.600v.1"/>',
  shield: '<path d="M12 3l7.500 3v5.500c0 4.500-3.200 7.800-7.500 9.500-4.300-1.700-7.500-5-7.500-9.500V6z"/>',
  trash: '<path d="M4.500 6.500h15M9.500 6.500V4h5v2.500M6.500 6.500l1 13.500h9l1-13.500"/>',
}
const icon = (name, size = 22, width = 2) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`

// Datas em AAAA-MM-DD
const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
const WEEKDAYS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado']
const cap = (text) => text[0].toUpperCase() + text.slice(1)
const at = (iso) => new Date(iso + 'T12:00')
const isoOf = (date) => [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
const addDays = (iso, n) => { const date = at(iso); date.setDate(date.getDate() + n); return isoOf(date) }
const dayMonth = (iso) => `${at(iso).getDate()} de ${MONTHS[at(iso).getMonth()]}`
const long = (iso) => `${cap(WEEKDAYS[at(iso).getDay()])}, ${dayMonth(iso)}`
const near = (iso) => (iso === TODAY ? 'hoje' : iso === addDays(TODAY, -1) ? 'ontem' : dayMonth(iso).replace(/(de ...).*/, '$1'))
const slash = (iso) => iso.split('-').reverse().join('/')

const TABS = { today: ['Hoje', 'house'], diary: ['Diário', 'book'], plan: ['Plano', 'target'], meeting: ['Reunião', 'doc'] }

let data = seed()
const ui = {
  tab: 'today', pushed: null, day: TODAY, month: TODAY.slice(0, 7), picked: null,
  filter: { type: '', waiting: false }, period: '27', sections: Object.keys(SECTIONS),
  theme: 'system', motion: 'system', sheet: null, notice: null, scroll: {},
}
let opener = null // quem abriu a folha, para o foco voltar

const phone = $('#phone'), base = $('#base'), scroll = $('#scroll'), overlay = $('#overlay')
const byDate = (a, b) => b.date.localeCompare(a.date)
const on = (day) => data.entries.filter(({ date }) => date === day)

// ---- Peças

const button = (act, label, name, extra = '') => `<button ${extra} data-act="${act}" aria-label="${label}">${icon(name)}</button>`
const group = (rows) => `<div class="group">${rows.join('')}</div>`
const chevron = `<span class="go">${icon('right', 16, 2.4)}</span>`
const row = (act, name, label, value = '', kind = '') =>
  `<button class="row ${kind}" data-act="${act}">${name ? `<span class="lead">${icon(name)}</span>` : ''}<span class="in"><span class="grow">${label}</span>${value && `<span class="value">${value}</span>`}${chevron}</span></button>`
const selectRow = (key, name, label, options, value) =>
  `<label class="row">${name ? `<span class="lead">${icon(name)}</span>` : ''}<span class="in"><span class="grow">${label}</span><span class="value pick" aria-hidden="true">${esc(options.find(([v]) => v === value)[1])}</span><select data-set="${key}">${options.map(([v, text]) => `<option value="${esc(v)}" ${v === value ? 'selected' : ''}>${esc(text)}</option>`).join('')}</select></span></label>`
const waitingTag = `<span class="tag">${icon('clock', 14, 2.2)}Aguardando resposta</span>`
const entryRow = (entry, { date = false, tag = true } = {}) => `
  <button class="row entry" data-act="open:${entry.id}"><img src="${assets[entry.type]}" alt=""><span class="in">
  <span class="top"><b>${TYPES[entry.type].title}</b>${date ? `<span class="hint">${near(entry.date)}</span>` : ''}</span>
  <span class="hint">${esc(entry.note || TYPES[entry.type].when)}</span>${tag && entry.waiting ? waitingTag : ''}</span></button>`

const dayButton = (iso, selected, act, letter = '') => {
  const has = on(iso).length > 0
  const label = `${dayMonth(iso)}${iso === TODAY ? ', hoje' : ''}${has ? ', com registro' : ''}`
  const classes = ['day', has && 'has', iso > TODAY && 'future', iso === TODAY && 'today'].filter(Boolean).join(' ')
  return `<button class="${classes}" data-act="${act}:${iso}" aria-label="${label}" aria-pressed="${iso === selected}" ${iso > TODAY ? 'aria-disabled="true"' : ''}>${letter && `<small>${letter}</small>`}<i>${at(iso).getDate()}</i><u></u></button>`
}
const calendar = (month, selected, act) => {
  const first = month + '-01'
  const total = new Date(+month.slice(0, 4), +month.slice(5), 0).getDate()
  const days = Array.from({ length: total }, (_, i) => dayButton(addDays(first, i), selected, act))
  return `<div><div class="cal-head"><h2>${cap(MONTHS[+month.slice(5) - 1])} de ${month.slice(0, 4)}</h2>
    ${button('month:-1', 'Mês anterior', 'left')}${button('month:1', 'Próximo mês', 'right', month >= TODAY.slice(0, 7) ? 'disabled' : '')}</div>
    <div class="cal">${[...'DSTQQSS'].map((l) => `<span class="dow" aria-hidden="true">${l}</span>`).join('')}${'<span></span>'.repeat(at(first).getDay())}${days.join('')}</div></div>`
}
const typeButtons = (act) => `<div class="types">${Object.entries(TYPES).map(([id, type]) => `<button class="type" data-act="${act}:${id}"><img src="${assets[id]}" alt="">${type.name}</button>`).join('')}</div>`

// ---- Resumo da reunião

function summary() {
  const from = addDays(TODAY, -Number(ui.period))
  const list = data.entries.filter(({ date }) => date >= from).sort(byDate)
  const of = (...types) => list.filter(({ type }) => types.includes(type))
  const line = (e, ...parts) => [slash(e.date).slice(0, 5), ...parts, e.note].filter(Boolean).join(' · ')
  const count = (n, one, many) => n && `${n} ${n === 1 ? one : many}`
  const totals = [count(of('full_day').length, 'dia completo', 'dias completos'), count(of('short_day').length, 'dia encurtado', 'dias encurtados'), count(of('stay_home').length, 'pedido para ficar em casa', 'pedidos para ficar em casa')].filter(Boolean).join(' · ')
  const all = {
    days: [totals, ...of('short_day', 'stay_home').map((e) => line(e, e.role, e.hours && `${e.hours} h fora da escola`))].filter(Boolean),
    incidents: of('incident').map((e) => line(e, e.role)),
    chats: of('chat').map((e) => (e.waiting ? 'Aguardando resposta · ' : '') + line(e, e.channel, e.role)),
    supports: data.supports.filter((s) => s.answer).map((s) => `${s.text}: ${s.answer}`),
    goals: data.goals.map((g) => `${g.text}: ${g.criterion || 'como vamos saber que esta meta foi alcançada?'}`),
  }
  return {
    from,
    sections: [['O que funcionou', of('worked').map((e) => line(e))], ...Object.keys(SECTIONS).filter((id) => ui.sections.includes(id)).map((id) => [SECTIONS[id], all[id]])].filter(([, items]) => items.length),
  }
}
const summaryText = ({ from, sections }) =>
  [`Reunião escolar / PEI / PAEE`, `${data.profile.nick} · ${data.profile.grade} · ${slash(from)} a ${slash(TODAY)}`, ...sections.map(([title, items]) => `\n${title}\n${items.map((i) => '• ' + i).join('\n')}`)].join('\n')

// ---- Telas

const SCREENS = {
  today() {
    const start = addDays(ui.day, -at(ui.day).getDay())
    const week = [...'DSTQQSS'].map((letter, i) => dayButton(addDays(start, i), ui.day, 'day', letter)).join('')
    const waiting = data.entries.filter((e) => e.waiting).sort(byDate)
    const entries = on(ui.day)
    return {
      title: 'Hoje', sub: long(ui.day),
      left: `<button class="month glass" data-act="pick-day" aria-label="Escolher outro dia">${icon('left', 18, 2.4)}${cap(MONTHS[at(ui.day).getMonth()])}</button>`,
      body: `<div class="week">${week}</div>
        ${ui.day !== TODAY ? '<button class="soft" data-act="day:' + TODAY + '">Voltar para hoje</button>' : ''}
        <div class="hello"><div><h2>Como foi o dia de ${esc(data.profile.nick)}?</h2><p class="hint">Um toque em Dia completo já guarda.</p></div><span class="bird"><img src="${assets.bird}" alt=""></span></div>
        ${typeButtons('new')}
        ${entries.length ? `<h2 class="section">${ui.day === TODAY ? 'Registros de hoje' : 'Registros deste dia'}</h2>${group(entries.map((e) => entryRow(e)))}` : ''}
        ${waiting.length ? `<h2 class="section">Aguardando resposta</h2>${group(waiting.map((e) => entryRow(e, { date: true, tag: false })))}` : ''}`,
    }
  },
  diary() {
    const { type, waiting } = ui.filter
    const list = data.entries.filter((e) => (!type || e.type === type) && (!waiting || e.waiting) && (ui.picked ? e.date === ui.picked : e.date.startsWith(ui.month))).sort(byDate)
    const days = [...new Set(list.map((e) => e.date))]
    const filtered = type || waiting
    const names = [type && TYPES[type].title, waiting && 'Aguardando resposta'].filter(Boolean).join(' e ')
    return {
      title: 'Diário',
      right: button('filter', filtered ? 'Filtrar registros, filtro ligado' : 'Filtrar registros', 'filter', `class="icon" ${filtered ? 'style="color:var(--tint);background:var(--pill)"' : ''}`),
      body: `${calendar(ui.month, ui.picked, 'pick')}
        ${filtered ? `<p class="hint">${names}: ${list.length} ${list.length === 1 ? 'registro' : 'registros'}</p><button class="soft" data-act="clear-filter">Limpar filtros</button>` : ''}
        ${ui.picked ? '<button class="soft" data-act="pick:">Ver o mês inteiro</button>' : ''}
        ${days.map((day) => `<h2 class="section">${long(day)}</h2>${group(list.filter((e) => e.date === day).map((e) => entryRow(e)))}`).join('')}
        ${days.length ? '' : `<div class="prose"><h2>${ui.picked ? 'Nenhum registro neste dia' : 'Nenhum registro neste mês'}</h2><p class="hint">Se quiser guardar algo, toque em Registrar, no alto da tela.</p></div>`}`,
    }
  },
  plan() {
    return {
      title: 'Plano', sub: `PEI / PAEE de ${esc(data.profile.nick)}`,
      body: `<h2 class="section">Metas</h2>
        ${group([...data.goals.map((g) => `<button class="row" data-act="goal:${g.id}"><span class="in"><span class="grow" style="flex:1 1 60%"><b style="font-weight:600">${esc(g.text)}</b><br><span class="hint">${esc(g.criterion || 'Como vamos saber que esta meta foi alcançada?')}</span>${g.criterion ? '' : '<br><span class="tag">Em aberto</span>'}</span>${chevron}</span></button>`),
          `<button class="row" data-act="goal:" style="color:var(--tint)">${icon('plus', 20, 2.4)}<span class="in">Adicionar meta</span></button>`])}
        <h2 class="section">Apoios desta semana</h2>
        ${group(data.supports.map((s) => `<div class="support"><h3 id="${s.id}">${esc(s.text)}</h3><div class="seg" role="group" aria-labelledby="${s.id}">${ANSWERS.map((a) => `<button data-act="answer:${s.id}:${a}" aria-pressed="${s.answer === a}">${a}</button>`).join('')}</div></div>`))}
        <p class="foot">Toque de novo em uma resposta para tirar.</p>
        ${group([row('push:help', 'help', 'O que é PEI e PAEE?')])}`,
    }
  },
  meeting() {
    const report = summary()
    const n = ui.sections.length, total = Object.keys(SECTIONS).length
    return {
      title: 'Reunião',
      right: button('share', 'Compartilhar em PDF', 'share', 'class="icon"'),
      body: `${group([selectRow('period', 'clock', 'Período', Object.entries(PERIODS), ui.period), row('sections', 'filter', 'O que incluir', n === total ? 'Todas as seções' : `${n} de ${total} seções`)])}
        <div class="paper" role="img" aria-label="Prévia da folha que a escola vai ler. O texto completo está no botão abaixo.">
          <header><b>Reunião escolar / PEI / PAEE</b><div>${esc(data.profile.nick)} · ${esc(data.profile.grade)} · ${slash(report.from)} a ${slash(TODAY)}</div></header>
          ${report.sections.map(([title, items]) => `<div><h3>${title}</h3><ul>${items.slice(0, 4).map((i) => `<li>${esc(i)}</li>`).join('')}${items.length > 4 ? `<li>E mais ${items.length - 4}</li>` : ''}</ul></div>`).join('') || '<p>Nenhum registro neste período.</p>'}
          <footer><span>Registro da família · Para conversar com a escola.</span><span>1 / 1</span></footer></div>
        <button class="soft" data-act="full-text">Ver o texto completo</button>`,
    }
  },
  settings() {
    return {
      title: 'Ajustes',
      body: `${group([row('profile', '', `<b style="font-size:1.25rem;font-weight:600">${esc(data.profile.nick)}</b><br><span class="hint">${esc(data.profile.grade)} · Brasil · PEI / PAEE</span>`)])}
        ${group([selectRow('theme', 'sun', 'Modo', [['system', 'Como no aparelho'], ['light', 'Sempre claro'], ['dark', 'Sempre escuro']], ui.theme), selectRow('motion', 'motion', 'Movimento', [['system', 'Como no aparelho'], ['reduced', 'Reduzido']], ui.motion)])}
        ${group([row('fake:Guardar uma cópia:No app, você cria uma senha e escolhe onde salvar o arquivo.', 'save', 'Guardar uma cópia'), row('fake:Trazer uma cópia:No app, você escolhe o arquivo e escreve a senha da cópia.', 'restore', 'Trazer uma cópia')])}
        <p class="foot">O diário fica só neste aparelho. Se você apagar o app, ele só volta com uma cópia.</p>
        ${group([row('push:help', 'help', 'Ajuda'), row('push:about', 'info', 'Sobre o Pitoku'), row('fake:Política de privacidade:No app, a política abre no navegador e precisa de internet.', 'shield', 'Política de privacidade')])}
        ${group([row('erase', 'trash', 'Apagar tudo', '', 'danger')])}`,
    }
  },
  help: () => ({
    title: 'Ajuda',
    body: `<div class="prose"><h2>PEI</h2><p>Plano educacional individualizado. Reúne as metas e os apoios combinados para um estudante.</p></div>
      <div class="prose"><h2>PAEE</h2><p>Plano de atendimento educacional especializado. Organiza o atendimento que complementa a sala comum.</p></div>
      <p class="foot">Texto resumido para o protótipo. No app, cada explicação traz a fonte e a data.</p>`,
  }),
  about: () => ({
    title: 'Sobre o Pitoku',
    body: `<div class="prose"><h2>Onde o diário fica</h2><p>Só neste aparelho, cifrado. Não há conta, anúncio nem medição de uso, e nós não recebemos o diário.</p></div>
      <div class="prose"><h2>O que o Pitoku não faz</h2><p>Não faz diagnóstico, não dá parecer e não dá nota à escola.</p></div>
      <div class="prose"><h2>Fale com a gente</h2><p>contato@alvyntech.com</p></div>`,
  }),
}

function render({ top = false } = {}) {
  const key = ui.pushed?.at(-1) ?? ui.tab
  const keep = top ? 0 : scroll.scrollTop
  const { title, sub, body, left = '', right = '' } = SCREENS[key]()
  scroll.innerHTML = `<h1 class="large" tabindex="-1">${title}</h1>${sub ? `<p class="sub">${sub}</p>` : ''}${body}`
  $('#bar').innerHTML = `${ui.pushed ? button('back', 'Voltar', 'left', 'class="round glass"') : left}<span class="title" aria-hidden="true">${title}</span>
    ${ui.pushed ? '<span style="width:46px"></span>' : `<div class="capsule glass">${right}${button('push:settings', 'Ajustes', 'gear', 'class="icon"')}</div><button class="round prominent" data-act="new" aria-label="Registrar">${icon('plus', 24, 2.4)}</button>`}`
  $('#tabs').innerHTML = Object.entries(TABS).map(([id, [name, image]]) => `<button role="tab" data-act="tab:${id}" aria-selected="${id === ui.tab}">${icon(image, 24)}${name}</button>`).join('')
  scroll.scrollTop = keep
  const dark = ui.theme === 'dark' || (ui.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
  phone.dataset.theme = dark ? 'dark' : 'light'
  phone.classList.toggle('still', ui.motion === 'reduced')
  syncTitle()
}
const syncTitle = () => phone.classList.toggle('scrolled', scroll.scrollTop > 44)

function notify(text, undo) {
  ui.notice = text && { undo }
  phone.classList.toggle('has-notice', Boolean(text))
  $('#notice').hidden = !text
  $('#notice').innerHTML = text ? `<span role="status">${esc(text)}</span>${undo ? '<button data-act="undo">Desfazer</button>' : ''}<button data-act="dismiss" aria-label="Fechar aviso">${icon('close', 18, 2.4)}</button>` : ''
}

// ---- Folhas: uma por vez, por cima das abas

const sheet = (title, body, { done = '', label = 'Guardar', medium = false } = {}) => `<div class="veil" data-act="close"></div>
  <div class="sheet ${medium ? 'medium' : ''}" role="dialog" aria-modal="true" aria-labelledby="sheet-title"><span class="grab"></span>
  <div class="head"><div class="side">${button('close', 'Fechar', 'close', 'class="round glass"')}</div><h2 id="sheet-title" tabindex="-1">${title}</h2>
  <div class="side">${done ? `<button class="done prominent" data-act="${done}">${label}</button>` : ''}</div></div><div class="body">${body}</div></div>`
const alertBox = (title, text, buttons) => `<div class="veil"></div><div class="alert" role="alertdialog" aria-modal="true" aria-labelledby="alert-title" aria-describedby="alert-text">
  <h2 id="alert-title" tabindex="-1">${title}</h2><p id="alert-text">${text}</p>${buttons.map(([act, label, kind = '']) => `<button class="${kind}" data-act="${act}">${label}</button>`).join('')}</div>`
const option = (act, label, checked, role = 'radio') => `<button class="row" role="${role}" aria-checked="${checked}" data-act="${act}"><span class="in"><span class="grow">${label}</span><span class="lead">${checked ? icon('check', 20, 2.6) : ''}</span></span></button>`
const textBox = (key, label, value, placeholder = '') => `<div class="note"><label for="f-${key}">${label}</label><textarea id="f-${key}" data-draft="${key}" placeholder="${placeholder}">${esc(value || '')}</textarea></div>`

const SHEETS = {
  choose: () => sheet('Novo registro', `<p>O que você quer guardar?</p>${typeButtons('type')}`, { medium: true }),
  form({ draft }) {
    const type = TYPES[draft.type]
    const choices = (key, label, list) => selectRow('draft.' + key, '', label, [['', 'Não informado'], ...list.map((v) => [v, v])], draft[key] ?? '')
    const fields = {
      hours: () => `<label class="row"><span class="in"><span class="grow">Horas fora da escola</span><input type="text" inputmode="decimal" placeholder="Ex.: 1,5" data-draft="hours" value="${esc(draft.hours ?? '')}"></span></label>`,
      role: () => choices('role', draft.type === 'stay_home' ? 'Quem fez o pedido?' : 'Quem participou?', ROLES),
      channel: () => choices('channel', 'Meio da conversa', CHANNELS),
      support: () => choices('support', 'Qual apoio ajudou?', data.supports.map((s) => s.text)),
      waiting: () => `<label class="row"><span class="in"><span class="grow">Aguardando resposta</span><input class="switch" type="checkbox" role="switch" data-draft="waiting" ${draft.waiting ? 'checked' : ''}></span></label>`,
    }
    return sheet(draft.id ? 'Editar registro' : 'Novo registro', `
      <div class="group"><div class="row entry"><img src="${assets[draft.type]}" alt=""><span class="in"><span class="top"><b>${type.title}</b>${draft.id ? '' : '<button data-act="new" style="color:var(--tint);min-height:44px;margin:-10px 0;padding:0 4px">Trocar</button>'}</span><span class="hint">${type.when}</span></span></div></div>
      ${textBox('note', type.ask, draft.note, 'Uma frase já basta.')}
      <p class="foot">Use funções, como “direção” ou “colega A”. Evite nomes de outras crianças.</p>
      ${group([`<label class="row"><span class="in"><span class="grow">Data</span><input type="date" max="${TODAY}" data-draft="date" value="${draft.date}"></span></label>`, ...type.fields.map((f) => fields[f]())])}
      <p class="foot">Só a data é obrigatória.</p>`, { done: 'save' })
  },
  entry({ id }) {
    const e = data.entries.find((x) => x.id === id)
    const facts = [['Data', long(e.date)], ['Horas fora da escola', e.hours], ['Meio da conversa', e.channel], ['Quem participou', e.role], ['Apoio', e.support]].filter(([, v]) => v)
    return sheet(TYPES[e.type].name, `
      <div class="prose"><p>${esc(e.note || TYPES[e.type].when)}</p>${e.waiting ? waitingTag : ''}</div>
      ${group(facts.map(([k, v]) => `<div class="row"><span class="in"><span class="grow">${k}</span><span class="hint">${esc(v)}</span></span></div>`))}
      ${e.waiting ? `<button class="soft" data-act="answered:${id}">Marcar como respondida</button>` : ''}
      ${group([row('delete:' + id, 'trash', 'Apagar registro', '', 'danger')])}`, { done: 'edit:' + id, label: 'Editar', medium: true })
  },
  pickDay: () => sheet('Dia do registro', calendar(ui.month, ui.day, 'day'), { medium: true }),
  filter: () => sheet('Filtrar', `${group([option('f-waiting', 'Aguardando resposta', ui.filter.waiting, 'checkbox')])}
    <div role="radiogroup" aria-label="Tipo de registro">${group([['', { title: 'Todos os tipos' }], ...Object.entries(TYPES)].map(([id, t]) => option('f-type:' + id, t.title, ui.filter.type === id)))}</div>`, { medium: true }),
  sections: () => sheet('O que incluir', `${group(Object.entries(SECTIONS).map(([id, name]) => option('section:' + id, name, ui.sections.includes(id), 'checkbox')))}<p class="foot">“O que funcionou” abre sempre o resumo e não pode ser desligado.</p>`, { medium: true }),
  fullText: () => sheet('Texto completo', `<div class="prose"><pre>${esc(summaryText(summary()))}</pre></div>`),
  goal: ({ draft }) => sheet(draft.id ? 'Editar meta' : 'Nova meta', `${textBox('text', 'O que está no plano?', draft.text)}${textBox('criterion', 'Como vamos saber que foi alcançada?', draft.criterion, 'Se o plano não diz, deixe em branco.')}<p class="foot">Sem essa resposta, a meta fica em aberto e vira uma pergunta para a reunião.</p>`, { done: 'save-goal' }),
  profile: ({ draft }) => sheet('Perfil', `${textBox('nick', 'Apelido', draft.nick)}<p class="foot">Use um apelido, e não o nome completo.</p>`, { done: 'save-profile', medium: true }),
  leave: () => alertBox('Sair sem guardar?', 'O que você escreveu ainda não foi guardado e vai se perder.', [['stay', 'Continuar escrevendo'], ['discard', 'Sair sem guardar', 'danger']]),
  erase: ({ step }) => step === 1
    ? alertBox('Apagar tudo?', 'Saem o perfil, o plano e todos os registros deste aparelho.', [['discard', 'Manter o diário'], ['erase-2', 'Continuar', 'danger']])
    : alertBox('Apagar de vez?', 'Não dá para desfazer. Só uma cópia guardada antes traz o diário de volta.', [['discard', 'Manter o diário'], ['erase-3', 'Apagar tudo', 'danger']]),
  fake: ({ title, text }) => alertBox(title, text, [['discard', 'Entendi']]),
}

function open(kind, more = {}) {
  if (!ui.sheet) opener = document.activeElement?.dataset?.act
  const same = ui.sheet?.kind === kind
  const top = same ? $('.body', overlay)?.scrollTop : 0
  ui.sheet = { kind, ...more }
  overlay.innerHTML = SHEETS[kind](ui.sheet)
  base.inert = true
  if (same) {
    for (const el of overlay.children) el.style.animation = 'none'
    if ($('.body', overlay)) $('.body', overlay).scrollTop = top
  }
  $('[tabindex="-1"]', overlay).focus()
}
function close() {
  ui.sheet = null
  overlay.innerHTML = ''
  base.inert = false
  render()
  ;(opener && [...base.querySelectorAll('[data-act]')].find((b) => b.dataset.act === opener) || $('.large')).focus({ preventScroll: true })
}
const dirty = () => {
  const s = ui.sheet
  return s?.draft && JSON.stringify(s.draft) !== s.before && Object.entries(s.draft).some(([k, v]) => !['type', 'date', 'id'].includes(k) && v)
}
const openForm = (draft) => open('form', { draft, before: JSON.stringify(draft) })
/** Redesenha a folha aberta e devolve o foco ao controle tocado. */
const refresh = (act) => {
  open(ui.sheet.kind, ui.sheet)
  ;[...overlay.querySelectorAll('[data-act]')].find((b) => b.dataset.act === act)?.focus()
}
// Um aviso com Desfazer continua na tela; os outros somem ao mudar de lugar.
const go = (change) => { Object.assign(ui, change); if (!ui.notice?.undo) notify(); render({ top: true }); $('.large').focus({ preventScroll: true }) }

// ---- Ações. O nome vem de data-act="ação:valor:outro"

let nextId = 100
const ACTIONS = {
  tab(id) {
    if (id === ui.tab && !ui.pushed) return scroll.scrollTo({ top: 0, behavior: ui.motion === 'reduced' ? 'auto' : 'smooth' })
    go({ tab: id, pushed: null, picked: null, month: TODAY.slice(0, 7) })
  },
  push: (id) => go({ pushed: [...(ui.pushed ?? []), id] }),
  back: () => go({ pushed: ui.pushed.length > 1 ? ui.pushed.slice(0, -1) : null }),
  day(iso) { if (iso > TODAY) return; ui.day = iso; ui.sheet ? close() : render() },
  'pick-day'() { ui.month = ui.day.slice(0, 7); open('pickDay') },
  pick(iso) { if (iso > TODAY) return; ui.picked = iso === ui.picked ? null : iso || null; render() },
  month(step) {
    const [y, m] = ui.month.split('-').map(Number)
    ui.month = isoOf(new Date(y, m - 1 + Number(step), 1, 12)).slice(0, 7)
    ui.picked = null
    if (ui.sheet) refresh('month:' + step)
    else render()
  },
  new(type) {
    const date = ui.tab === 'today' && !ui.pushed ? ui.day : TODAY
    if (type === 'full_day') {
      if (on(date).some((e) => e.type === 'full_day')) return notify('Este dia já está no diário como dia completo.')
      const entry = { id: 'e' + nextId++, type, date, note: '' }
      data.entries.push(entry)
      render()
      return notify('Dia completo guardado.', () => { data.entries = data.entries.filter((e) => e !== entry) })
    }
    if (type) openForm({ type, date, note: '' })
    else open('choose', { draft: ui.sheet?.draft })
  },
  type(type) {
    const { date = ui.tab === 'today' && !ui.pushed ? ui.day : TODAY, note = '' } = ui.sheet.draft ?? {}
    openForm({ type, date, note })
    if (note) ui.sheet.before = ''
  },
  save() {
    const { draft } = ui.sheet
    const old = data.entries.find((e) => e.id === draft.id)
    const entry = { ...draft, date: draft.date || TODAY, id: draft.id ?? 'e' + nextId++ }
    data.entries = [...data.entries.filter((e) => e !== old), entry]
    if (!old) Object.assign(ui, { tab: 'today', pushed: null, day: entry.date })
    close()
    notify(old ? 'Alterações guardadas.' : 'Registro guardado.', () => { data.entries = [...data.entries.filter((e) => e !== entry), ...(old ? [old] : [])] })
  },
  open: (id) => open('entry', { id }),
  edit: (id) => openForm({ ...data.entries.find((e) => e.id === id) }),
  answered(id) {
    const entry = data.entries.find((e) => e.id === id)
    entry.waiting = false
    close()
    notify('Conversa marcada como respondida.', () => { entry.waiting = true })
  },
  delete(id) {
    const entry = data.entries.find((e) => e.id === id)
    data.entries = data.entries.filter((e) => e !== entry)
    close()
    notify('Registro apagado.', () => { data.entries.push(entry) })
  },
  undo() { ui.notice.undo(); notify(); render(); $('.large').focus({ preventScroll: true }) },
  dismiss: () => notify(),
  filter: () => open('filter'),
  'f-waiting'() { ui.filter.waiting = !ui.filter.waiting; refresh('f-waiting') },
  'f-type'(type = '') { ui.filter.type = type; refresh('f-type:' + type) },
  'clear-filter'() { ui.filter = { type: '', waiting: false }; render() },
  goal(id) { const draft = { ...(data.goals.find((g) => g.id === id) ?? { text: '', criterion: '' }) }; open('goal', { draft, before: JSON.stringify(draft) }) },
  'save-goal'() {
    const { draft } = ui.sheet
    if (!draft.text.trim()) return $('#f-text').focus()
    const old = data.goals.find((g) => g.id === draft.id)
    if (old) Object.assign(old, draft)
    else data.goals.push({ ...draft, id: 'g' + nextId++ })
    close()
    notify('Meta guardada.')
  },
  answer(id, value) { const s = data.supports.find((x) => x.id === id); s.answer = s.answer === value ? '' : value; render(); $(`[data-act="answer:${id}:${value}"]`).focus() },
  sections: () => open('sections'),
  section(id) { ui.sections = ui.sections.includes(id) ? ui.sections.filter((s) => s !== id) : [...ui.sections, id]; refresh('section:' + id) },
  'full-text': () => open('fullText'),
  share: () => open('fake', { title: 'Compartilhar em PDF', text: 'O PDF não tem senha: quem receber consegue ler. No app, aqui abre o compartilhamento do iPhone.' }),
  profile() { const draft = { ...data.profile }; open('profile', { draft, before: JSON.stringify(draft) }) },
  'save-profile'() { const nick = ui.sheet.draft.nick.trim(); if (!nick) return $('#f-nick').focus(); data.profile.nick = nick; close() },
  fake: (title, text) => open('fake', { title, text }),
  erase: () => open('erase', { step: 1 }),
  'erase-2': () => open('erase', { step: 2 }),
  'erase-3'() { data = { ...seed(), entries: [], goals: [], supports: [] }; Object.assign(ui, { tab: 'today', pushed: null, day: TODAY }); close(); notify('Tudo foi apagado. Recarregue a página para trazer o exemplo.') },
  close: () => (dirty() ? open('leave', { back: ui.sheet }) : close()),
  stay() { const { kind, ...rest } = ui.sheet.back; open(kind, rest) },
  discard: () => close(),
}

document.addEventListener('click', (event) => {
  const target = event.target.closest('[data-act]')
  if (!target || !phone.contains(target)) return
  const [name, ...args] = target.dataset.act.split(':')
  ACTIONS[name](...args)
})
document.addEventListener('input', ({ target }) => {
  const { draft, set } = target.dataset
  if (draft) ui.sheet.draft[draft] = target.type === 'checkbox' ? target.checked : target.value
  else if (set?.startsWith('draft.')) {
    ui.sheet.draft[set.slice(6)] = target.value
    target.previousElementSibling.textContent = target.selectedOptions[0].text
  }
  else if (set) { ui[set] = target.value; render(); $(`[data-set="${set}"]`).focus() }
})
document.addEventListener('keydown', (event) => {
  if (!ui.sheet) return
  if (event.key === 'Escape') ACTIONS[ui.sheet.kind === 'leave' ? 'stay' : 'close']()
  if (event.key !== 'Tab') return
  // O foco não sai da folha aberta.
  const all = [...overlay.querySelectorAll('button,input,select,textarea')]
  const last = event.shiftKey ? all[0] : all.at(-1)
  if (document.activeElement === last || (event.shiftKey && document.activeElement.tabIndex < 0)) {
    event.preventDefault()
    ;(event.shiftKey ? all.at(-1) : all[0]).focus()
  }
})
scroll.addEventListener('scroll', syncTitle)
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => render())

// Painel da demonstração: imita ajustes do iPhone
$('.demo').addEventListener('input', ({ target }) => {
  if (target.name === 'type') {
    document.documentElement.style.setProperty('--type', target.value)
    phone.classList.toggle('big', Number(target.value) > 1.3)
  }
  if (target.name === 'width') phone.style.setProperty('--w', target.value + 'px')
  if (target.name === 'opaque') phone.classList.toggle('opaque', target.checked)
})

render()
