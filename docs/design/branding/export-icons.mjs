// Refaz os ícones e as imagens do app a partir de simbolo.svg. Uso: npm run icons
import {fileURLToPath} from 'node:url'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {Resvg} from '@resvg/resvg-js'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const APP='../../../assets/brand/'
const symbol=readFileSync('simbolo.svg','utf8')
const art=symbol.slice(symbol.indexOf('<g id="capa"'),symbol.indexOf('</svg>'))
const svg=(content,title='Pitoku')=>symbol.slice(0,symbol.indexOf('<title>'))+'<title>'+title+'</title>\n  '+content+'</svg>\n'
const paint=(drawing,colors)=>Object.entries(colors).reduce((s,[from,to])=>s.replaceAll(from,to),drawing)
const background=color=>'<rect width="1024" height="1024" fill="'+color+'"/>\n  '
const inSquare=drawing=>'<g transform="translate(61.44 54) scale(.88)">'+drawing+'</g>'
const icon=svg(background('white')+inSquare(art))
const mini=svg('<path fill="#6C3BFF" d="M52 170q0-50 55-45 222 14 360 123v653Q304 796 97 790q-45-4-45-48Z"/><path fill="#00C2D1" d="M972 170q0-50-55-45-222 14-360 123v653q163-105 370-111 45-4 45-48Z"/>')
const adaptive=svg('<g transform="translate(205 187) scale(.60)">'+art+'</g>')
// O iOS desenha o fundo escuro por baixo do ícone, então esta versão fica transparente.
const iosDark=svg(inSquare(art))
// O iOS tinge pela claridade: páginas claras, capa mais apagada. O fundo é opaco porque o Expo troca transparência por branco.
const iosTinted=svg(background('black')+inSquare(paint(art,{'#6C3BFF':'#C8C8C8','#00C2D1':'#FFFFFF','#4924B8':'#6E6E6E','#008FAF':'#8C8C8C'})))
for(const [name,data] of Object.entries({'icone':icon,'mini':mini,'android-foreground':adaptive,'android-mono':adaptive.replaceAll(/fill="#\w+"/g,'fill="black"'),'ios-escuro':iosDark,'ios-tingido':iosTinted})) writeFileSync(name+'.svg',data)
const png=(source,destination,side)=>writeFileSync(destination,new Resvg(readFileSync(source+'.svg','utf8'),{fitTo:{mode:'width',value:side},font:{loadSystemFonts:false}}).render().asPng())
for(const s of [1024,512,192,180,96,48,32,16]) png(s<=32?'mini':'icone','pitoku-'+s+'.png',s)
// O que o app.json usa.
mkdirSync(APP,{recursive:true})
for(const [source,destination] of Object.entries({'icone':'icon-ios-light','ios-escuro':'icon-ios-dark','ios-tingido':'icon-ios-tinted','android-foreground':'icon-android-foreground','android-mono':'icon-android-mono','simbolo':'splash'})) png(source,APP+destination+'.png',1024)
// O personagem das boas-vindas, que aparece com até 480 dp de largura.
png('../assets/passarinho-diario',APP+'bird.png',1360)
// Um desenho por tipo de registro. Com a letra no máximo, chega a 80 dp: 240 px em uma tela 3x.
const ENTRIES='../../../assets/entries/'
mkdirSync(ENTRIES,{recursive:true})
// The site keeps its names.
for(const [svg,type] of Object.entries({'dia-completo':'full-day','dia-encurtado':'short-day','ficar-em-casa':'stay-home','incidente':'incident','conversa':'chat','funcionou':'worked'})) png('../../../site/desenhos/'+svg,ENTRIES+type+'.png',240)
