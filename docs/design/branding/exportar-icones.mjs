// Refaz os ícones a partir de simbolo.svg. Uso: node docs/design/branding/exportar-icones.mjs (precisa do rsvg-convert)
import {fileURLToPath} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const symbol=readFileSync('simbolo.svg','utf8')
const art=symbol.slice(symbol.indexOf('<g id="capa"'),symbol.indexOf('</svg>'))
const svg=(content,title='Pitoku')=>symbol.slice(0,symbol.indexOf('<title>'))+'<title>'+title+'</title>\n  '+content+'</svg>\n'
const icon=svg('<rect width="1024" height="1024" fill="white"/>\n  <g transform="translate(61.44 54) scale(.88)">'+art+'</g>')
const mini=svg('<path fill="#6C3BFF" d="M52 170q0-50 55-45 222 14 360 123v653Q304 796 97 790q-45-4-45-48Z"/><path fill="#00C2D1" d="M972 170q0-50-55-45-222 14-360 123v653q163-105 370-111 45-4 45-48Z"/>')
const adaptive=svg('<g transform="translate(205 187) scale(.60)">'+art+'</g>')
for(const [name,data] of Object.entries({'icone':icon,'mini':mini,'android-foreground':adaptive,'android-mono':adaptive.replaceAll(/fill="#\w+"/g,'fill="black"')})) writeFileSync(name+'.svg',data)
for(const s of [1024,512,192,180,96,48,32,16]){
  execFileSync('rsvg-convert',['-w',String(s),'-h',String(s),'-o','pitoku-'+s+'.png', s<=32?'mini.svg':'icone.svg'])
}
