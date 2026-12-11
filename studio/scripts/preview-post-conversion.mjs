import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createHash, randomUUID } from 'node:crypto'
import { htmlToPortableText } from '@portabletext/html'
import { JSDOM } from 'jsdom'

// Review artifact only: this script has no Sanity client and never updates the dataset.
const live = process.argv.includes('--live')
const destination = process.argv.slice(2).find(arg => arg !== '--live')
if (!destination) throw new Error('Provide an output path, for example /tmp/digital-command-post-conversion.json')
const source = resolve(import.meta.dirname, '../../migration/sanity/import.ndjson')
let posts
let visibleDrafts = []
if (live) {
  const project = process.env.SANITY_STUDIO_PROJECT_ID
  const dataset = process.env.SANITY_STUDIO_DATASET
  const token = process.env.SANITY_API_TOKEN
  if (project !== 'qkuizxl3' || dataset !== 'production' || !token) throw new Error('Expected the existing read token for qkuizxl3 / production in studio/.env')
  const query = '*[_type == "post"]{_id,_rev,path,legacyHtml,body}'
  const endpoint = `https://${project}.api.sanity.io/v2021-06-07/data/query/${dataset}?perspective=raw&query=${encodeURIComponent(query)}`
  const response = await fetch(endpoint, { headers: { Authorization: `Bearer ${token}` } })
  if (!response.ok) throw new Error(`Sanity read failed with HTTP ${response.status}`)
  const documents = (await response.json()).result
  visibleDrafts = documents.filter(doc => doc._id.startsWith('drafts.'))
  posts = documents.filter(doc => !doc._id.startsWith('drafts.'))
} else {
  posts = (await readFile(source, 'utf8')).trim().split('\n').map(JSON.parse).filter(doc => doc._type === 'post')
}
const cleanText = value => value.replace(/\s+/g, '')
const cellText = cell => {
  const copy = cell.cloneNode(true)
  for (const br of copy.querySelectorAll('br')) br.replaceWith('\n')
  return copy.textContent.trim()
}

const draftIds = new Set(visibleDrafts.map(draft => draft._id.slice('drafts.'.length)))
const excluded = posts.filter(post => draftIds.has(post._id) || (Array.isArray(post.body) && post.body.length))
const results = posts.filter(post => !draftIds.has(post._id) && (!Array.isArray(post.body) || !post.body.length)).map(post => {
  if (typeof post.legacyHtml !== 'string' || !post.path) throw new Error(`Missing imported HTML or path in ${post._id}`)
  const document = new JSDOM(post.legacyHtml).window.document
  const warnings = []
  for (const tag of ['iframe', 'video', 'audio', 'svg', 'script', 'form']) {
    if (document.querySelector(tag)) warnings.push(`Unsupported element: ${tag}`)
  }
  if (document.querySelector('figure a[href], a[href] img')) warnings.push('Linked image requires manual review')
  const linkTargets = new Map()
  for (const link of document.querySelectorAll('a[href]')) {
    const href = link.getAttribute('href')
    const targets = linkTargets.get(href) || new Set()
    targets.add(link.getAttribute('target') || '_self')
    linkTargets.set(href, targets)
  }
  if ([...linkTargets.values()].some(targets => targets.size > 1 || [...targets].some(target => !['_blank', '_self'].includes(target)))) warnings.push('Ambiguous link target behavior requires manual review')
  if ([...document.querySelectorAll('figure')].some(figure => figure.querySelectorAll('img').length !== 1)) warnings.push('Figure without exactly one image requires manual review')
  if (document.querySelector('table a, table img, table [colspan], table [rowspan]')) warnings.push('Complex table requires manual review')
  if ([...document.querySelectorAll('ul, ol')].some(list => ['UL', 'OL'].includes(list.nextElementSibling?.tagName))) warnings.push('Adjacent lists may merge during conversion')

  const rules = [{
    deserialize(element, _next, createBlock) {
      if (element.tagName === 'HR') return createBlock({ _type: 'contentDivider' })
      if (element.tagName === 'FIGURE' || element.tagName === 'IMG') {
        const image = element.tagName === 'IMG' ? element : element.querySelector('img')
        if (!image) return undefined
        return createBlock({ _type: 'figure', sourceUrl: image.getAttribute('src') || image.getAttribute('data-src') || '', alt: image.getAttribute('alt') || '', ...(element.querySelector('figcaption')?.textContent.trim() ? { caption: element.querySelector('figcaption').textContent.trim() } : {}) })
      }
      if (element.tagName === 'TABLE') {
        const rows = [...element.querySelectorAll('tr')]
        const headerRow = Boolean(rows[0]?.closest('thead') || rows[0]?.querySelector('th'))
        const body = headerRow ? rows.slice(1) : rows
        const rowHeaders = body.length > 0 && body.every(row => row.firstElementChild?.tagName === 'TH' || row.firstElementChild?.querySelector('strong'))
        return createBlock({ _type: 'contentTable', headerRow, rowHeaders, rows: rows.map(row => ({ _type: 'tableRow', _key: randomUUID(), cells: [...row.children].filter(cell => ['TD', 'TH'].includes(cell.tagName)).map(cellText) })) })
      }
      return undefined
    },
  }]
  const body = htmlToPortableText(post.legacyHtml, { parseHtml: html => new JSDOM(html).window.document, rules })
  for (const block of body) {
    for (const mark of block.markDefs || []) {
      const targets = linkTargets.get(mark.href)
      if (mark._type === 'link' && targets?.size === 1 && targets.has('_blank')) mark.openInNewTab = true
    }
  }
  const outputText = body.map(block => block._type === 'block' ? (block.children || []).map(span => span.text || '').join('') : block._type === 'figure' ? block.caption || '' : block._type === 'contentTable' ? (block.rows || []).map(row => row.cells.join('')).join('') : '').join('')
  if (cleanText(document.body.textContent) !== cleanText(outputText)) warnings.push('Text or ordering differs from source')
  const inputLinks = [...document.querySelectorAll('a[href]')].map(link => link.getAttribute('href')).sort()
  const outputLinks = body.flatMap(block => block._type === 'block' ? (block.markDefs || []).filter(mark => mark._type === 'link').map(mark => mark.href) : []).sort()
  if (JSON.stringify(inputLinks) !== JSON.stringify(outputLinks)) warnings.push('Links differ from source')
  const inputImages = [...document.querySelectorAll('img')].map(image => image.getAttribute('src') || image.getAttribute('data-src') || '').sort()
  const outputImages = body.filter(block => block._type === 'figure').map(figure => figure.sourceUrl).sort()
  if (JSON.stringify(inputImages) !== JSON.stringify(outputImages)) warnings.push('Images differ from source')
  return { id: post._id, path: post.path, ...(post._rev ? { sourceRevision: post._rev } : {}), sourceHtmlSha256: createHash('sha256').update(post.legacyHtml).digest('hex'), warnings, body }
})

await writeFile(destination, `${JSON.stringify({ source: live ? 'Sanity qkuizxl3 / production, published posts' : 'Saved WordPress export; not live Sanity content', generatedAt: new Date().toISOString(), visibleDraftCount: live ? visibleDrafts.length : null, excluded: excluded.map(post => ({ id: post._id, path: post.path, reason: draftIds.has(post._id) ? 'A visible draft exists' : 'Already has structured body content' })), posts: results }, null, 2)}\n`, { flag: 'wx' })
const needsReview = results.filter(result => result.warnings.length)
console.log(`Prepared ${results.length} local previews; ${excluded.length} posts with visible drafts or structured content excluded; ${needsReview.length} have automated warnings. Every preview still needs editorial and visual review.`)
if (live) console.log(`Visible post drafts: ${visibleDrafts.length}. Visibility depends on the robot's permissions.`)
for (const result of needsReview) console.log(`${result.path}: ${result.warnings.join('; ')}`)
