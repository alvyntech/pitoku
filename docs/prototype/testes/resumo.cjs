// Exercita o gerador que roda no navegador sem precisar de internet ou de biblioteca de PDF.
const fs=require('node:fs'), assert=require('node:assert/strict'),vm=require('node:vm')
process.chdir(require('node:path').resolve(__dirname,'..'))
const code=['dados','resumo'].map(x=>fs.readFileSync('src/'+x+'.js','utf8')).join('\n')
const sample=vm.runInNewContext(code+`
const person=example('br'), pref=meetingDefaults()
const original=summary(person,pref), a4=pageLayout(original)
assert.equal(original.secs[0][0],'O que funcionou')
assert.equal(a4.cut,false)
assert(plainReport(original).includes(question))
assert(!plainReport(original).includes('Prefiro saber'))
const copy={...pref,voice:true}
person.events.unshift({type:'voice',private:true,date:today(),note:'exemplo confidencial'})
assert(!plainReport(summary(person,copy)).includes('exemplo confidencial'))
for(let index=0;index<380;index++){
 const type=['incident','good','chat','full','short','home','voice'][index%7]
 person.events.push({type,shared:true,date:today(),note:('Texto de exemplo '+index+' ').repeat(49)})
}
for(const region of Object.keys(locales)){
 person.locale=region
 const stress=pageLayout(summary(person,copy))
 assert(stress.cut)
 assert(stress.ops.filter(e=>e.size===11).every(e=>e.y<779))
}
const noEvents=summary(blank('A',1,'br'),pref)
assert(noEvents.secs[0][1][0].includes('Ainda não'))
assert(pageLayout(summary(blank('ユ',1,'on'),pref)).printOnly)
makePDF(a4)
`,{assert,crypto})
assert.equal(Buffer.from(sample).toString('latin1').match(/\/Type \/Page\b/g).length,1)
if(process.argv.includes('--exemplo'))fs.writeFileSync('materiais/resumo-exemplo.pdf',sample)
console.log('Resumo de uma página, excesso de registros, ordem, cinco localidades, privacidade e texto alternativo verificados.')
