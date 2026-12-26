const locales={
 br:{place:'Brasil',tag:'PEI / PAEE',plan:'PEI',full:'Plano Educacional Individualizado',aux:'PAEE',desc:'Plano de Atendimento Educacional Especializado',team:'Professor(a) do AEE',staff:'Profissional de apoio',org:'Ministério dos Direitos Humanos e da Cidadania',url:'https://www.gov.br/mdh/pt-br/navegue-por-temas/pessoa-com-deficiencia/publicacoes/cartilha-de-direitos-da-pessoa-com-deficiencia/WEB___Cartilha_direitos___v4.pdf#page=13'},
 on:{place:'Ontário',tag:'IEP',plan:'IEP',full:'Individual Education Plan',aux:'SERT',desc:'Special Education Resource Teacher',team:'Professor(a) de educação especial',staff:'Assistente educacional',org:'Governo de Ontário',url:'https://www.ontario.ca/page/individual-education-plans'},
 bc:{place:'Colúmbia Britânica',tag:'IEP',plan:'IEP',full:'Individual Education Plan',aux:'BC',desc:'British Columbia',team:'Equipe de apoio da escola',staff:'Assistente educacional',org:'Governo da Colúmbia Britânica',url:'https://studentsuccess.gov.bc.ca/glossary'},
 sk:{place:'Saskatchewan',tag:'IIP',plan:'IIP',full:'Inclusion and Intervention Plan',aux:'School division',desc:'Divisão escolar',team:'Equipe da divisão escolar',staff:'Assistente educacional',org:'Governo de Saskatchewan',url:'https://www.saskatchewan.ca/residents/education-and-learning/prek-12-education-early-learning-and-schools/supporting-students'},
 qc:{place:'Québec',tag:'Plan d’intervention',plan:'PI',full:'Plan d’intervention',aux:'Adaptation scolaire',desc:'Adaptação escolar',team:'Equipe de adaptação escolar',staff:'Técnico(a) em educação especializada',org:'Governo do Québec',url:'https://www.quebec.ca/education/prescolaire-primaire-et-secondaire/ressources-outils-reseau-scolaire/eleves-handicapes-difficultes-adaptation-apprentissage'}
}
const optionsNames=[
 ['Pitoku','Brasil','','Diário do plano escolar','br']
]
const types={
 full:{name:'Dia completo',title:'Dia completo',hint:'Ficou na escola durante todo o período.',color:'#fff5d9'},
 short:{name:'Dia encurtado',title:'Dia encurtado',hint:'Entrou mais tarde ou saiu antes do horário.',color:'#efeaff'},
 home:{name:'Ficar em casa',title:'Pedido para ficar em casa',hint:'A escola pediu que ficasse em casa.',color:'#fff0e3'},
 incident:{name:'Incidente',title:'Incidente',hint:'Um fato que você quer lembrar.',color:'#ffe8ee'},
 chat:{name:'Conversa',title:'Conversa com a escola',hint:'Uma troca com a equipe escolar.',color:'#e4f2ff'},
 good:{name:'Funcionou',title:'Algo que funcionou',hint:'Um apoio ou uma situação que ajudou.',color:'#e0f8ed'},
 voice:{name:'Voz do jovem',title:'Voz do jovem',hint:'Nota compartilhada com a família.',color:'#eee8ff'}
}
const answers=['Sim','Em parte','Não','Não sei']
const channels=['WhatsApp','E-mail','Ligação','Bilhete','Reunião','Pessoalmente']
const stages=['Educação infantil',...Array.from({length:9},(_,n)=>(n+1)+'º ano'),'1º médio','2º médio','3º médio','Outro']
const stageLabel=(n,key)=>key==='br'||n==13?stages[n]:key==='qc'?(n===0?'Maternelle':n<=6?'Primaire '+n:'Secondaire '+(n-6)):(n===0?'Kindergarten':'Grade '+n)
const ISO=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
const today=()=>ISO(new Date())
const dateOf=s=>new Date(s+'T12:00:00')
const day=(d=0,s=today())=>{const x=dateOf(s);x.setDate(x.getDate()+d);return ISO(x)}
const monday=s=>day(-((dateOf(s).getDay()+6)%7),s)
const fmt=(s,options={day:'numeric',month:'short'})=>dateOf(s).toLocaleDateString('pt-BR',options).replaceAll('.','')
const numeric=s=>s.split('-').reverse().join('/')
const labelDay=s=>s===today()?'Hoje':s===day(-1)?'Ontem':fmt(s,{day:'numeric',month:'short',...(s.slice(0,4)!==today().slice(0,4)?{year:'numeric'}:{})})
const spanDays=(a,b)=>a.slice(0,7)===b.slice(0,7)?Number(a.slice(-2))+' a '+fmt(b):fmt(a)+' a '+fmt(b)
const id=()=>crypto.randomUUID?.() || String(Date.now())+String(Math.random()).slice(2)
const blank=(nick,grade,locale)=>({id:id(),nick,grade,locale,events:[],goals:[],aids:[],reviews:{},vault:null})
function example(locale){
 const p=blank('Léo',8,locale)
 p.photo=true
 p.goals=[{id:'g1',title:'Começar as atividades com mais autonomia',criterion:'Iniciar a tarefa após consultar o roteiro, em 3 de 5 oportunidades.'},{id:'g2',title:'Participar das conversas em grupo',criterion:''}]
 p.aids=['Roteiro visual das atividades','Tempo extra para as tarefas','Pausa em local tranquilo'].map((title,i)=>({id:'a'+i,title}))
 let w=monday(today())
 p.reviews={[w]:{a0:0},[day(-7,w)]:{a0:0,a1:1,a2:3},[day(-14,w)]:{a0:1,a1:3,a2:0}}
 const ago=n=>{let d=day(-1);while(n>0||[0,6].includes(dateOf(d).getDay())){if(![0,6].includes(dateOf(d).getDay()))n--;d=day(-1,d)}return d}
 const add=(n,type,note,extra={})=>p.events.push({id:id(),type,date:ago(n),note,history:[],...extra})
 add(0,'good','Com o roteiro visual, começou a atividade por conta própria.',{aid:p.aids[0].title})
 add(1,'chat','Perguntei sobre o tempo extra na próxima prova.',{role:'Professor(a)',channel:'WhatsApp',pending:true})
 add(2,'full','Participou de todas as aulas, inclusive da educação física.')
 add(3,'short','Saiu após o almoço a pedido da escola.',{hours:'2',role:'Coordenação'})
 add(4,'voice','Prefiro saber antes quando a aula vai mudar de sala.',{shared:true})
 add(5,'good','A pausa na biblioteca ajudou na volta para a sala.',{aid:p.aids[2].title})
 add(6,'incident','O sinal tocou durante a leitura. A turma fez uma pausa.')
 add(7,'home','A escola avisou que a sala estava em manutenção.',{role:'Direção'})
 add(8,'full','')
 add(11,'chat','Combinamos um aviso antes das trocas de sala.',{role:'Coordenação',channel:'Reunião',pending:false})
 return p
}
const question='Como vamos saber que esta meta foi alcançada?'
const eventTitle=e=>e.private?'Nota privada':types[e.type].title
const facts=e=>e.private?'Só o jovem pode ler esta nota.':[e.channel,e.role,e.hours?e.hours+' h fora da escola':'',e.aid,e.note].filter(Boolean).join(' · ')
const sorted=p=>p.events.slice().sort((a,b)=>b.date.localeCompare(a.date))
const active=items=>items.filter(i=>!i.archived)
const meetingDefaults=()=>({start:day(-27),end:today(),days:true,incident:true,chat:true,goals:true,aids:true,voice:false,extra:''})

