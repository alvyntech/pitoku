const fs=require('node:fs'),path=require('node:path')
const app=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8')
const target=process.argv[2]||path.join(__dirname,'navegador.html')
let html=`<html lang="pt-BR"><meta charset="utf-8"><title>Pitoku · Medidas</title><style>body{font:18px system-ui;color:#181339}iframe{border:0;position:absolute;left:0;top:100%;transform:scale(.2);transform-origin:0 0}p{margin:8px}#out{font:16px monospace;white-space:pre-line}</style><body><h1>Pitoku · Verificação responsiva</h1><div id="out"></div><div id="host"></div><script>
const spec=[[320,640],[360,770],[390,844],[430,895],[768,1024],[900,850],[1024,768],[1280,810],[1440,900],[1728,980]]
const source=${JSON.stringify(app.replace("let theme='auto'","let theme='light'")).replaceAll('</script>','<\\/script>')};
const host=document.getElementById('host'),output=document.getElementById('out')
async function run(){
 for(const [w,h] of spec){
 const frame=document.createElement('iframe');frame.width=w;frame.height=h;
 const loaded=new Promise(r=>frame.onload=r)
 frame.srcdoc=source;host.append(frame)
 await loaded
 const doc=frame.contentDocument, win=frame.contentWindow
 await doc.fonts.ready
 const click=k=>doc.querySelector('[data-act="'+k+'"]').click()
 const wait=()=>new Promise(r=>setTimeout(r,18))
 let issues=[],count=0
 const inspect=name=>{
  count++
  const root=doc.documentElement
  const kids=[...doc.querySelectorAll('button,input:not([type=checkbox]),select,textarea')]
  let small=kids.find(a=>a.offsetWidth&&(a.offsetWidth<48||a.offsetHeight<48))
  if(root.scrollWidth>root.clientWidth+1)issues.push(name+' overflow '+root.scrollWidth+'/'+root.clientWidth)
  if(small)issues.push(name+' small '+(small.getAttribute('aria-label')||small.innerText)+' '+small.offsetWidth+'x'+small.offsetHeight)
  const pop=doc.querySelector('dialog[open]');if(pop&&pop.scrollWidth>pop.clientWidth+2)issues.push(name+' modal '+pop.scrollWidth+'/'+pop.clientWidth)
 }
 inspect('hoje')
 if(w===390){
  const themeButton=doc.querySelector('main [data-act="mode"]')
  themeButton.click()
  if(doc.documentElement.dataset.theme!=='dark')issues.push('escuro')
  themeButton.click()
  if(doc.documentElement.dataset.theme!=='light')issues.push('claro')
 }
 for(const t of ['short','home','incident','chat','good']){click('new:'+t);inspect(t);click('close')}
 for(const page of ['diario','plano','semana','reuniao','voz','ajustes','ajuda','inicio']){
 if(page==='semana')click('week');else click('go:'+page)
 await wait()
 if(page==='reuniao'){
  let o=[...doc.querySelectorAll('.paper text')].filter(t=>t.getBBox().width+t.getBBox().x>567)
  if(o.length)issues.push('corte pdf '+o[0].textContent)
 }
 inspect(page)
 }
 if(w===390){
  click('motion')
  await wait()
  const movers=doc.getAnimations().filter(a=>!['fade',undefined].includes(a.animationName))
  if(doc.documentElement.dataset.motion!=='off'||movers.length)issues.push('redução de movimentos')
  click('motion')
 }
 click('step:1');inspect('intro2')
 click('step:2');inspect('cadastro')
 const name=doc.querySelector('input[name=nick]')
 name.value='Aparecida';name.dispatchEvent(new win.Event('input',{bubbles:true}))
 doc.querySelector('select[name=grade]').value='4'
 doc.querySelector('form').requestSubmit()
 await wait()
 inspect('novo');if(!doc.querySelector('.hero')?.textContent.includes('Aparecida'))issues.push('perfil')
 if(w===390) {
 click('go:ajustes');await wait();click('wipe');click('wipe2');click('erase');await wait()
 if(!doc.querySelector('.s0'))issues.push('apagar')
 }
 const line=document.createElement('p')
 line.textContent='TESTE '+w+' × '+h+' '+count+' estados · '+(issues.join(' / ')||'sem estouro ou alvo abaixo de 48 px')
 output.append(line)
 frame.remove()
 }
 output.append('FIM testes')
}
run().catch(e=>output.append('ERRO '+e.message+' '+e.stack.slice(0,225)))</script></body></html>`
fs.writeFileSync(target,html)
console.log('Abra no navegador',target)

