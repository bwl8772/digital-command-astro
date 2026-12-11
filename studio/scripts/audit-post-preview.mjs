import { access, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { JSDOM } from 'jsdom'
import { createHash } from 'node:crypto'
import { contentLink } from '../../web/src/lib/content-link.ts'

const root = resolve(import.meta.dirname, '../..')
const live = process.argv.includes('--live')
let posts
if (live) {
  const previewPath = process.argv.slice(2).find(arg => arg !== '--live')
  if (!previewPath) throw new Error('Provide the live conversion preview file after --live.')
  const preview = JSON.parse(await readFile(previewPath, 'utf8'))
  if (preview.source !== 'Sanity qkuizxl3 / production, published posts' || !Array.isArray(preview.posts)) throw new Error('Expected a live Sanity conversion preview.')
  const project = process.env.SANITY_STUDIO_PROJECT_ID
  const dataset = process.env.SANITY_STUDIO_DATASET
  const token = process.env.SANITY_API_TOKEN
  if (project !== 'qkuizxl3' || dataset !== 'production' || !token) throw new Error('Expected the existing Studio read token for qkuizxl3 / production.')
  const query = '*[_type == "post" && !(_id in path("drafts.**"))]{_id,_rev,path,legacyHtml}'
  const endpoint = `https://${project}.api.sanity.io/v2021-06-07/data/query/${dataset}?perspective=raw&query=${encodeURIComponent(query)}`
  const response = await fetch(endpoint, { headers: { Authorization: `Bearer ${token}` } })
  if (!response.ok) throw new Error(`Sanity read failed with HTTP ${response.status}`)
  const current = new Map((await response.json()).result.map(post => [post._id, post]))
  posts = preview.posts.map(candidate => {
    const post = current.get(candidate.id)
    if (!post || post.path !== candidate.path || post._rev !== candidate.sourceRevision || typeof post.legacyHtml !== 'string' || createHash('sha256').update(post.legacyHtml).digest('hex') !== candidate.sourceHtmlSha256) {
      throw new Error(`Published source changed or is unavailable for ${candidate.path}; regenerate the preview.`)
    }
    return post
  })
} else {
  const data = await readFile(resolve(root, 'migration/sanity/import.ndjson'), 'utf8')
  posts = data.trim().split('\n').map(JSON.parse).filter(doc => doc._type === 'post')
}
const errors = []
const warnings = []
const normalize = value => value.replace(/\s+/g, '')
let imageCount = 0
let linkCount = 0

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
  const headingStructure = parent => [...parent.querySelectorAll('h2,h3,h4,h5,h6')]
    .map(node => [node.tagName, normalize(node.textContent)])
  if (JSON.stringify(headingStructure(source)) !== JSON.stringify(headingStructure(output))) warnings.push(`${post.path}: heading levels need review`)
  const listStructure = parent => [...parent.querySelectorAll('ul, ol')].map(list => {
    let depth = 0
    for (let ancestor = list.parentElement; ancestor && ancestor !== parent; ancestor = ancestor.parentElement) {
      if (ancestor.matches('ul, ol')) depth++
    }
    return [list.tagName, depth]
  })
  if (JSON.stringify(listStructure(source)) !== JSON.stringify(listStructure(output))) warnings.push(`${post.path}: list types or nesting need review`)
  for (const [name, selector] of [['bold', 'strong, b'], ['italic', 'em, i']]) {
    // Nested equivalent tags can be flattened by Portable Text. Compare the
    // emphasized text once, rather than treating nested markup as extra content.
    const emphasis = parent => {
      let result = ''
      const walk = (node, active) => {
        const marked = active || (node.nodeType === 1 && node.matches(selector))
        if (node.nodeType === 3 && marked) result += normalize(node.textContent)
        for (const child of node.childNodes) walk(child, marked)
      }
      walk(parent, false)
      return result
    }
    if (emphasis(source) !== emphasis(output)) warnings.push(`${post.path}: ${name} formatting needs review`)
  }
  const linkData = (parent, sourceSide) => [...parent.querySelectorAll('a[href]')].flatMap(link => {
    const text = normalize(link.textContent)
    if (!text) return []
    let href = link.getAttribute('href') || ''
    if (sourceSide && /^https?:\/\/command\s+academy\/?$/i.test(href)) href = '/digital-academy'
    if (sourceSide && href === '#' && text === 'DigitalCommand') href = '/'
    const target = contentLink(href)
    if (!target) return []
    return [{ text, href: target, newTab: link.getAttribute('target') === '_blank' }]
  })
  const expectedLinks = linkData(source, true)
  linkCount += expectedLinks.length
  if (JSON.stringify(expectedLinks) !== JSON.stringify(linkData(output, false))) warnings.push(`${post.path}: link destinations or new-tab behavior need review`)
  if (source.querySelectorAll('ul, ol').length !== output.querySelectorAll('ul, ol').length) warnings.push(`${post.path}: list grouping needs review`)
}

console.log(`Checked ${posts.length} converted posts, ${imageCount} images, and ${linkCount} link destinations against ${live ? 'current published Sanity revisions' : 'the saved export'}: ${errors.length} errors, ${warnings.length} review warnings.`)
for (const message of [...errors, ...warnings]) console.log(message)
if (errors.length) process.exitCode = 1
