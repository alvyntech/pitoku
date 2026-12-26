// Confere as promessas da landing que ninguém perceberia quebradas: sem script, sem nada
// de fora, sem link morto e sem promessa de resultado. Uso: node scripts/conferir-site.mjs
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '../site')
const ENDERECO = 'https://pitoku.alvyntech.com/'
const AVISO = 'Não substitui a escola, a equipe clínica nem orientação jurídica.'
const DE_FORA = [/^https:\/\/pitoku\.alvyntech\.com\//, /^https:\/\/alvyntech\.com\/pitoku\/$/, /^https:\/\/github\.com\/alvyntech\/pitoku\//, /^mailto:contato@alvyntech\.com(\?|$)/]

const paginas = readdirSync(SITE, { recursive: true }).filter((arquivo) => arquivo.endsWith('index.html'))
assert(paginas.includes('index.html'), 'falta o index.html')
// As lojas e o app apontam para este endereço.
assert(paginas.includes(join('privacidade', 'index.html')), 'falta a política de privacidade')
assert(readFileSync(join(SITE, 'index.html'), 'utf8').includes('href="privacidade/"'), 'a página inicial não leva à política')

for (const pagina of paginas) {
  const html = readFileSync(join(SITE, pagina), 'utf8')
  const pasta = dirname(pagina) === '.' ? '' : `${dirname(pagina)}/`
  assert(html.includes(`<link rel="canonical" href="${ENDERECO}${pasta}">`), `${pagina}: endereço próprio`)
  assert(html.includes(AVISO), `${pagina}: aviso`)
  assert.doesNotMatch(html, /<script|<iframe|<form|\son\w+=|\sstyle=/i, `${pagina}: script, formulário ou estilo embutido`)
  assert.doesNotMatch(html, /terapia|tratamento|reabilita|garant/i, `${pagina}: promessa`)

  for (const [, alvo] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    if (/^\w+:|^\/\//.test(alvo)) {
      assert(DE_FORA.some((permitido) => permitido.test(alvo)), `${pagina}: endereço de fora: ${alvo}`)
    } else if (alvo.startsWith('#')) {
      assert(html.includes(`id="${alvo.slice(1)}"`), `${pagina}: âncora morta: ${alvo}`)
    } else {
      const caminho = alvo.split('#')[0]
      assert(existsSync(join(SITE, pasta, caminho, caminho.endsWith('/') ? 'index.html' : '')), `${pagina}: arquivo que falta: ${alvo}`)
    }
  }
}

for (const [, alvo] of readFileSync(join(SITE, 'estilo.css'), 'utf8').matchAll(/url\("([^"]+)"\)/g)) {
  assert(existsSync(join(SITE, alvo)), `estilo.css: arquivo que falta: ${alvo}`)
}
assert(existsSync(join(SITE, 'compartilhar.png')), 'falta a imagem de compartilhamento')
assert.equal(readFileSync(join(SITE, 'simbolo.svg'), 'utf8'), readFileSync(join(SITE, '../docs/design/branding/simbolo.svg'), 'utf8'), 'o símbolo do site é diferente do da marca')

console.log(`Site conferido: ${paginas.length} página(s).`)
