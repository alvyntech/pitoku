// Checks the landing page promises that nobody would notice were broken: no scripts, nothing
// external, no dead links and no promise of results. Usage: node scripts/check-site.mjs
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '../site')
const ADDRESS = 'https://pitoku.alvyntech.com/'
const NOTICE = 'Não substitui a escola, a equipe clínica nem orientação jurídica.'
const EXTERNAL = [/^https:\/\/pitoku\.alvyntech\.com\//, /^https:\/\/alvyntech\.com\/pitoku\/$/, /^https:\/\/github\.com\/alvyntech\/pitoku\//, /^mailto:contato@alvyntech\.com(\?|$)/]

const pages = readdirSync(SITE, { recursive: true }).filter((file) => file.endsWith('index.html'))
assert(pages.includes('index.html'), 'index.html is missing')
// The stores and the app point to this address.
assert(pages.includes(join('privacidade', 'index.html')), 'the privacy policy is missing')
assert(readFileSync(join(SITE, 'index.html'), 'utf8').includes('href="privacidade/"'), 'the home page does not link to the privacy policy')

for (const page of pages) {
  const html = readFileSync(join(SITE, page), 'utf8')
  const folder = dirname(page) === '.' ? '' : `${dirname(page)}/`
  assert(html.includes(`<link rel="canonical" href="${ADDRESS}${folder}">`), `${page}: canonical URL`)
  assert(html.includes(NOTICE), `${page}: notice`)
  assert.doesNotMatch(html, /<script|<iframe|<form|\son\w+=|\sstyle=/i, `${page}: script, form or inline style`)
  assert.doesNotMatch(html, /terapia|tratamento|reabilita|garant/i, `${page}: promise of results`)

  for (const [, target] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    if (/^\w+:|^\/\//.test(target)) {
      assert(EXTERNAL.some((allowed) => allowed.test(target)), `${page}: external URL: ${target}`)
    } else if (target.startsWith('#')) {
      assert(html.includes(`id="${target.slice(1)}"`), `${page}: dead anchor: ${target}`)
    } else {
      const path = target.split('#')[0]
      assert(existsSync(join(SITE, folder, path, path.endsWith('/') ? 'index.html' : '')), `${page}: missing file: ${target}`)
    }
  }
}

for (const [, target] of readFileSync(join(SITE, 'estilo.css'), 'utf8').matchAll(/url\("([^"]+)"\)/g)) {
  assert(existsSync(join(SITE, target)), `estilo.css: missing file: ${target}`)
}
assert(existsSync(join(SITE, 'compartilhar.png')), 'the sharing image is missing')
assert.equal(readFileSync(join(SITE, 'simbolo.svg'), 'utf8'), readFileSync(join(SITE, '../docs/design/branding/simbolo.svg'), 'utf8'), 'the site symbol differs from the brand symbol')

console.log(`Site checked: ${pages.length} page(s).`)
