const fs=require('fs'),assert=require('assert/strict')
const {JSDOM,VirtualConsole}=require('jsdom')
process.chdir(require('node:path').resolve(__dirname,'..'))
const vc=new VirtualConsole(),errors=[]
vc.on('jsdomError',e=>{if(e.type!=='css-parsing'){errors.push(e.message); console.error(e.cause||e.message)}})
const D=new JSDOM(fs.readFileSync('index.html','utf8'),{
 url:require('node:url').pathToFileURL(process.cwd()+'/index.html').href,
 runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,
 beforeParse(w){
  w.scrollTo=()=>{};w.matchMedia=()=>({matches:false,addEventListener(){}})
  Object.defineProperty(w.crypto,'subtle',{value:crypto.subtle})
  w.TextEncoder=TextEncoder;w.TextDecoder=TextDecoder;w.Blob=Blob;w.URL.createObjectURL=blob=>{global.last=blob;return 'blob:fake'};w.URL.revokeObjectURL=()=>{}
  w.HTMLCanvasElement.prototype.getContext=()=>({measureText:s=>({width:s.length*5.7})})
  w.HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','')}
  w.HTMLDialogElement.prototype.close=function(){this.removeAttribute('open')}
  w.HTMLAnchorElement.prototype.click=function(){}
 }
})
const w=D.window,$=q=>w.document.querySelector(q),all=q=>[...w.document.querySelectorAll(q)]
const tick=(n=18)=>new Promise(r=>setTimeout(r,n))
const el=q=>{const e=$(q);if(!e)throw new Error('missing '+q+' on '+w.location.hash+' : '+$('#app').textContent.slice(0,170)+'.. '+$('#popup').textContent.slice(-120)); return e}
const click=a=>el('[data-act="'+a+'"]').click(),first=q=>el(q).click()
const type=(k,v)=>{const n=el('[name="'+k+'"]');n.value=v;n.dispatchEvent(new w.Event('input',{bubbles:true}));n.dispatchEvent(new w.Event('change',{bubbles:true}))}
const go=async a=>{click('go:'+a);await tick();assert.equal(w.location.hash,'#'+a)}
const send=async (wait=10)=>{const form=el('form[data-form]');assert(form.checkValidity(),'invalid '+form.textContent);form.requestSubmit();await tick(wait)}
const detail=(n=0)=>all('.entry')[n].click()
const text=(q,s)=>assert(el(q).textContent.includes(s),q+' without '+s)
const missing=(q,s)=>assert(!el(q).textContent.includes(s),q+' includes '+s)
const closed=()=>assert(!$('#popup').open,'popup unexpectedly open')
const confirm=msg=>console.log('ok',msg)
async function run(){
 assert.equal(all('main .tile').length,6)
 for(let k of ['full','short','home','incident','chat','good']){
  click('new:'+k)
  if(k!=='full'){
   if(k==='short')type('hours','1.5')
   if(k==='chat'){type('channel','E-mail');first('[name=pending]')}
   type('note','teste '+k+' <ok>');await send()
   text('.recent','teste '+k+' <ok>');closed()
  }
 }
 confirm('6 eventos, horas, campo opcional e escape')
 click('undo');missing('.recent','teste good')
 await go('diario')
 click('filter:pending');text('#entries','teste chat');detail()
 first('[data-act^="respond:"]');missing('#entries','teste chat')
 click('filter:chat');detail();first('[data-act^="edit:"]');type('note','editado');await send();text('#entries','editado');detail()
 first('[data-act^="history:"]');text('#popup','teste chat');click('close')
 detail();first('[data-act^="remove:"]');missing('#entries','editado');click('undo');text('#entries','editado')
 confirm('pendências, marcar resposta, histórico, apagar e desfazer')
 await go('plano');click('planedit:goals');type('title','Meta sem medida');await send();text('.planitem','Como acompanhar')
 text('main','Meta sem medida')
 first('[data-act^="planedit:goals:"]');first('[data-act^="archive:"]');click('section:archive');first('[data-act^="restore:"]');click('section:aids');click('planedit:aids');type('title','Fones');await send()
 click('week');await tick();text('main','Fones')
 click('review:a1:1');assert.equal(el('[data-act="review:a1:1"]').getAttribute('aria-pressed'),'true')
 click('week:-1');click('review:a1:2');click('week:1');assert.equal(el('[data-act="review:a1:1"]').getAttribute('aria-pressed'),'true')
 confirm('metas, arquivo, restauração, apoios e semanas independentes')
 await go('reuniao');text('#report','O que funcionou');text('#report','Meta sem medida');text('#report','Como vamos saber');text('#report','editado')
 first('[name=chat]');missing('#report','editado');first('[name=chat]');click('pdf');assert(last.size>1000);assert((await last.text()).startsWith('%PDF-1.4'))
 confirm('resumo atualizado e PDF direto')
 await go('ajustes')
 for(const [l,t] of [['on','IEP'],['bc','IEP'],['sk','IIP'],['qc','Plan d’intervention'],['br','PEI']]){click('locale');click('region:'+l);text('main',t)}
 confirm('5 localidades')
 await go('voz');type('code','012345');type('confirm','012345');await send(600)
 type('note','nota privada do teste');await send(80)
 text('main','nota privada do teste')
 await go('diario');click('filter:all');missing('main','nota privada do teste');text('main','Nota privada')
 await go('reuniao');first('[name=voice]');missing('#report','nota privada do teste')
 await go('voz');type('code','012345');await send(600);first('[data-act^="share:"]');await tick(80)
 await go('reuniao');text('#report','nota privada do teste')
 await go('voz');type('code','012345');await send(600);first('[data-act^="share:"]');await tick(80)
 await go('diario');missing('main','nota privada do teste')
 confirm('código do jovem, privacidade padrão, compartilhamento e revogação')
 await go('ajustes');click('backup');type('password','pitoku-teste-1234');type('confirm','pitoku-teste-1234');await send(600)
 closed();const pack=JSON.parse(await last.text());assert.equal(pack.v,1)
 const base=await crypto.subtle.importKey('raw',new TextEncoder().encode('pitoku-teste-1234'),'PBKDF2',false,['deriveKey'])
 const key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:Buffer.from(pack.salt,'base64'),iterations:600000},base,{name:'AES-GCM',length:256},false,['decrypt'])
 const family=new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:Buffer.from(pack.iv,'base64')},key,Buffer.from(pack.data,'base64')))
 assert(!family.includes('nota privada do teste'));assert(family.includes('Meta sem medida'))
 confirm('cópia da família e isolamento do conteúdo do jovem')
 const orig=w.FormData
 w.FormData=class extends orig{get(name){return name==='file'?last:super.get(name)}}
 click('import');el('input[type=file]').required=false
 type('password','pitoku-teste-1234');await send(650);closed()
 w.FormData=orig
 await go('plano');text('main','Meta sem medida')
 await go('voz');type('code','012345');await send(650);text('main','nota privada do teste')
 await go('diario');missing('main','nota privada do teste')
 await go('ajustes')
 confirm('importar cópia, recuperar histórico e abrir o cofre com o código do jovem')
 click('wipe');click('wipe2');click('erase');text('main','Cada dia conta');click('step:1');click('step:2');type('nick','Sol');type('grade','3');type('locale','qc');await send(40);text('main','Sol');text('main','O diário está pronto')
 click('new:full');text('.recent','Dia completo');await go('ajustes');text('main','Québec')
 click('profiles');click('create');type('nick','Luz');type('grade','2');await send(30);text('main','Luz');text('main','O diário está pronto')
 confirm('apagar em duas etapas, onboarding, 1° registro e perfis independentes')
 await go('ajustes');click('compare');text('main','A · Hoje')
 click('variant:1');text('main','B · Registro')
 click('variant:1');text('main','C · Histórico');click('variant:0')
 confirm('três propostas de início')
 assert.deepEqual(errors,[])
}
run().then(()=>{console.log('OK');w.close();process.exit(0)}).catch(e=>{console.error(e.stack);process.exit(1)})
