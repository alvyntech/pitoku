// Confere as promessas da landing que ninguém perceberia quebradas: sem script, sem nada
// de fora, sem link morto e sem promessa de resultado. Uso: node scripts/check-site.mjs
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '../site')
const ADDRESS = 'https://pitoku.alvyntech.com/'
const NOTICE = 'Não substitui a escola, a equipe clínica nem orientação jurídica.'
const EXTERNAL = [/^https:\/\/pitoku\.alvyntech\.com\//, /^https:\/\/alvyntech\.com\/pitoku\/$/, /^https:\/\/github\.com\/alvyntech\/pitoku\//, /^mailto:contato@alvyntech\.com(\?|$)/]

const pages = readdirSync(SITE, { recursive: true }).filter((file) => file.endsWith('index.html'))
assert(pages.includes('index.html'), 'falta o index.html')
// As lojas e o app apontam para este endereço.
assert(pages.includes(join('privacidade', 'index.html')), 'falta a política de privacidade')
assert(readFileSync(join(SITE, 'index.html'), 'utf8').includes('href="privacidade/"'), 'a página inicial não leva à política')

for (const page of pages) {
  const html = readFileSync(join(SITE, page), 'utf8')
  const folder = dirname(page) === '.' ? '' : `${dirname(page)}/`
  assert(html.includes(`<link rel="canonical" href="${ADDRESS}${folder}">`), `${page}: endereço próprio`)
  assert(html.includes(NOTICE), `${page}: aviso`)
  assert.doesNotMatch(html, /<script|<iframe|<form|\son\w+=|\sstyle=/i, `${page}: script, formulário ou estilo embutido`)
  assert.doesNotMatch(html, /terapia|tratamento|reabilita|garant/i, `${page}: promessa`)

  for (const [, target] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    if (/^\w+:|^\/\//.test(target)) {
      assert(EXTERNAL.some((allowed) => allowed.test(target)), `${page}: endereço de fora: ${target}`)
    } else if (target.startsWith('#')) {
      assert(html.includes(`id="${target.slice(1)}"`), `${page}: âncora morta: ${target}`)
    } else {
      const path = target.split('#')[0]
      assert(existsSync(join(SITE, folder, path, path.endsWith('/') ? 'index.html' : '')), `${page}: arquivo que falta: ${target}`)
    }
  }
}

for (const [, target] of readFileSync(join(SITE, 'estilo.css'), 'utf8').matchAll(/url\("([^"]+)"\)/g)) {
  assert(existsSync(join(SITE, target)), `estilo.css: arquivo que falta: ${target}`)
}
assert(existsSync(join(SITE, 'compartilhar.png')), 'falta a imagem de compartilhamento')
assert.equal(readFileSync(join(SITE, 'simbolo.svg'), 'utf8'), readFileSync(join(SITE, '../docs/design/branding/simbolo.svg'), 'utf8'), 'o símbolo do site é diferente do da marca')

console.log(`Site conferido: ${pages.length} página(s).`)
