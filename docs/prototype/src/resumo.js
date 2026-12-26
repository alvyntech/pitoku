// O desenho da prévia e a folha A4 usam exatamente as mesmas posições, quebras e textos.
function summary(p,opt) {
 const es=sorted(p).filter(e=>!e.private && e.date>=opt.start&&e.date<=opt.end)
 const get=t=>es.filter(e=>e.type===t)
 const line=e=>[numeric(e.date).slice(0,5),facts(e)||eventTitle(e)].join('  ·  ')
 const secs=[['O que funcionou',get('good').map(line),'Ainda não há exemplos registrados neste período.']]
 const full=get('full'),short=get('short'),home=get('home')
 const count=xs=>new Set(xs.map(e=>e.date)).size
 const num=(n,s,pl)=>n+' '+(n===1?s:pl)
 if(opt.days) {
  const total=short.reduce((t,e)=>t+Number(e.hours||0),0)
  const xs=[num(count(full),'dia completo','dias completos')+'   ·   '+num(count(short),'dia encurtado','dias encurtados')+(total?' ('+total.toLocaleString('pt-BR')+' h informadas fora da escola)':'')+'   ·   '+num(home.length,'pedido para ficar em casa','pedidos para ficar em casa'),...es.filter(e=>['short','home'].includes(e.type)).map(e=>line({...e,note:eventTitle(e)+(e.note?' — '+e.note:'')}))]
  secs.push(['Dias na escola',xs])
 }
 if(opt.incident) secs.push(['Incidentes',get('incident').map(line),'Nenhum incidente registrado.'])
 if(opt.chat) secs.push(['Conversas com a escola',get('chat').sort((a,b)=>Number(!!b.pending)-Number(!!a.pending)).map(e=>(e.pending?'Aguardando resposta  ·  ':'')+line(e)),'Nenhuma conversa registrada.'])
 if(opt.aids) {
  const ws=Object.keys(p.reviews).filter(w=>w<=opt.end && day(6,w)>=opt.start).sort().reverse()
  const xs=active(p.aids).map(a=>{
   const rs=ws.map(w=>p.reviews[w]?.[a.id])
   const stat=answers.map((v,i)=>rs.includes(i)?v+' ('+rs.filter(r=>r===i).length+')':'').filter(Boolean)
   return a.title+'  —  '+(stat.join(', ')||'sem avaliação')
  })
  secs.push(['Apoios nas semanas do período',xs,'Nenhum apoio ativo.'])
 }
 if(opt.voice) secs.push(['Voz do jovem',get('voice').filter(e=>e.shared).map(line),'Nenhuma nota compartilhada.'])
 if(opt.goals) secs.push(['Metas e perguntas',active(p.goals).sort((a,b)=>Number(!!a.criterion)-Number(!!b.criterion)).map(g=>g.title+'  —  '+(g.criterion||question)),'Sem metas ativas.'])
 if(opt.extra.trim()) secs.push(['Para conversar', [opt.extra.trim()]])
 return {title:'Reunião escolar  /  '+locales[p.locale].tag,
 sub:p.nick+'   ·   '+stageLabel(p.grade,p.locale)+'   ·   '+numeric(opt.start)+' a '+numeric(opt.end),
 secs:secs.map(([label,xs,empty])=>[label,xs.length?xs:[empty]])}
}
const plainReport=r=>[r.title,r.sub,'',...r.secs.flatMap(([h,xs])=>[h,...xs.map(s=>'• '+s),'']),'Registro da família  ·  1 / 1'].join('\n')
const pdfEscapes={'€':128,'…':133,'‘':145,'’':146,'“':147,'”':148,'•':149,'–':150,'—':151}
const safeWin=s=>Array.from(s).every(c=>c.codePointAt(0)<256||pdfEscapes[c])
const pageWidth=(s,size)=>{
 if(typeof document==='undefined') return [...s].reduce((v,c)=>v+(/[il., ]/.test(c)?.29:/[MW@]/.test(c)?.91:.56),0)*size
 const ctx=pageWidth.canvas??=document.createElement('canvas').getContext('2d')
 ctx.font=size+'px Arial, sans-serif'
 return ctx.measureText(s).width
}
function fitText(str,maxLines,n=11) {
 let t=str.replace(/\s+/g,' ').trim(),out=[]
 while(t&&out.length<maxLines){
  let k=Math.min(t.length,140)
  while(k>0&&pageWidth(t.slice(0,k)+(out.length===maxLines-1?'…':''),n)>503) k--
  if(k<t.length&&t.lastIndexOf(' ',k)>k*.57) k=t.lastIndexOf(' ',k)
  out.push(t.slice(0,k))
  t=t.slice(k).trim()
 }
 if(t) out[out.length-1]+='…'
 return out
}
function pageLayout(r){
 let ops=[],cut=false
 const add=(x,y,size,s,bold=false)=>ops.push({x,y,size,s,bold})
 const rule=y=>ops.push({y})
 add(40,51,20,r.title,true)
 add(40,75,11.5,r.sub);rule(92)
 let room=Math.floor((766-105-r.secs.length*36)/15)
 let desired=r.secs.map(([,xs])=>xs.reduce((z,t)=>z+fitText(t,3).length,0))
 let budgets=desired.map(()=>1)
 for(let i=0;room>budgets.reduce((a,b)=>a+b,0)&&i<100;i++){
  const a=i%budgets.length
  if(budgets[a]<desired[a])budgets[a]++
 }
 let y=111
 for(const [i,[h,xs]] of r.secs.entries()){
  add(40,y+4,13,h,true)
  let remaining=budgets[i]
  y+=24
  for(let j=0;j<xs.length;j++){
   const lines=fitText(xs[j],Math.max(1,Math.min(3,remaining-(j<xs.length-1?1:0))))
   if(lines.at(-1)?.endsWith('…'))cut=true
   if(remaining===1&&j<xs.length-1){
    add(42,y,10.5,'+ '+(xs.length-j)+' itens no texto completo.');y+=15;cut=true;break
   }
   lines.forEach((line,n)=>{ add(42,y,11,(n?'   ':'•  ')+line);y+=15;remaining-- })
  }
  y+=12
 }
 rule(779)
 add(40,801,9.5,cut?'Registro da família  ·  Seleção de itens. Consulte o texto completo.':'Registro da família  ·  Para conversar com a escola.')
 add(530,801,10,'1 / 1',true)
 return {ops,cut,printOnly:ops.some(o=>o.s&&!safeWin(o.s))}
}
const paperSVG=({ops})=>`<svg viewBox="0 0 595 842" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" class="paper" fill="#1a1a1a" font-family="Arial,sans-serif"><rect width="595" height="842" fill="white"/>${ops.map(o=>o.s===undefined?`<path d="M40 ${o.y}H555" stroke="#777" stroke-width=".7"/>`:`<text x="${o.x}" y="${o.y}" font-size="${o.size}" font-weight="${o.bold?'bold':'normal'}">${esc(o.s)}</text>`).join('')}</svg>`
// Uma página com fontes PDF padrão e texto selecionável. Para outros alfabetos, usa a impressão do navegador.
function makePDF({ops}){
 const win=s=>Array.from(s,c=>String.fromCharCode(pdfEscapes[c]||c.codePointAt(0))).join('').replace(/[()\\]/g,c=>'\\'+c)
 const body=ops.map(o=>o.s==null?`0.5 G 0.6 w 40 ${842-o.y} m 555 ${842-o.y} l S`:`BT /F${o.bold?2:1} ${o.size} Tf ${o.x} ${842-o.y} Td (${win(o.s)}) Tj ET`).join('\n')+'\n'
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
 '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>',
 ...['Helvetica','Helvetica-Bold'].map(name=>'<< /Type /Font /Subtype /Type1 /BaseFont /'+name+' /Encoding /WinAnsiEncoding >>'),
 '<< /Length '+body.length+' >>\nstream\n'+body+'endstream']
 let out='%PDF-1.4\n%âãÏÓ\n',xref='xref\n0 7\n0000000000 65535 f \n'
 objects.forEach((obj,i)=>{xref+=String(out.length).padStart(10,'0')+' 00000 n \n';out+=(i+1)+' 0 obj\n'+obj+'\nendobj\n'})
 out+=xref+'trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n'+out.length+'\n%%EOF\n'
 return Uint8Array.from(out,c=>c.charCodeAt(0))
}

