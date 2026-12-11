import { access, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { JSDOM } from 'jsdom'

const root = resolve(import.meta.dirname, '../..')
const data = await readFile(resolve(root, 'migration/sanity/import.ndjson'), 'utf8')
const posts = data.trim().split('\n').map(JSON.parse).filter(doc => doc._type === 'post')
const errors = []
const warnings = []
const normalize = value => value.replace(/\s+/g, '')
let imageCount = 0

for (const post of posts) {
  const source = new JSDOM(post.legacyHtml).window.document.body
  const file = resolve(root, `web/dist${post.path}/index.html`)
  const output = new JSDOM(await readFile(file, 'utf8')).window.document.querySelector('.content-shell .prose')
  if (!output || output.classList.contains('legacy-html')) {
    errors.push(`${post.path}: converted body missing; build with CONVERSION_PREVIEW_FILE first`)
    continue
  }
  for (const item of output.querySelectorAll('.visually-hidden')) item.remove()
  if (normalize(source.textContent) !== normalize(output.textContent)) errors.push(`${post.path}: text differs`)
  const originalImages = source.querySelectorAll('img').length
  const images = [...output.querySelectorAll('img')]
  if (originalImages !== images.length) errors.push(`${post.path}: image count differs`)
  for (const image of images) {
    imageCount++
    const src = image.getAttribute('src') || ''
    if (src.startsWith('/')) {
      try { await access(resolve(root, `web/dist${decodeURI(src.split('?')[0])}`)) }
      catch { errors.push(`${post.path}: missing local image ${src}`) }
    }
  }
  // Table headers intentionally receive stronger semantic markup in the new renderer.
  for (const table of [...source.querySelectorAll('table'), ...output.querySelectorAll('table')]) table.remove()
  for (const [name, selector] of Object.entries({ headings: 'h2,h3,h4,h5,h6', items: 'li', links: 'a[href]' })) {
    const selectedText = parent => [...parent.querySelectorAll(selector)].map(node => normalize(node.textContent)).filter(Boolean).join('|')
    if (selectedText(source) !== selectedText(output)) warnings.push(`${post.path}: ${name} need review`)
  }
  if (source.querySelectorAll('ul, ol').length !== output.querySelectorAll('ul, ol').length) warnings.push(`${post.path}: list grouping needs review`)
}

console.log(`Checked ${posts.length} converted posts and ${imageCount} images: ${errors.length} errors, ${warnings.length} review warnings.`)
for (const message of [...errors, ...warnings]) console.log(message)
if (errors.length) process.exitCode = 1
