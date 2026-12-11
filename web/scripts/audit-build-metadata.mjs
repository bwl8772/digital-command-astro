import { readFile, readdir, stat } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { parse } from 'parse5'

const root = resolve(import.meta.dirname, '../dist')

async function htmlFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  return (await Promise.all(entries.map((entry) => {
    const path = join(directory, entry.name)
    return entry.isDirectory() ? htmlFiles(path) : entry.name.endsWith('.html') ? [path] : []
  }))).flat()
}

function walk(node, visit) {
  visit(node)
  for (const child of node.childNodes || []) walk(child, visit)
}

const problems = []
const indexableDescriptions = new Map()
let checked = 0
let redirects = 0
for (const file of await htmlFiles(root)) {
  const document = parse(await readFile(file, 'utf8'))
  const titles = []
  const descriptions = []
  const socialImages = []
  const twitterImages = []
  const canonicals = []
  const socialUrls = []
  let favicons = 0
  let mainLandmarks = 0
  let redirect = false
  let noIndex = false
  walk(document, (node) => {
    const attrs = Object.fromEntries((node.attrs || []).map(({ name, value }) => [name, value]))
    if (node.tagName === 'title') titles.push((node.childNodes || []).map((child) => child.value || '').join('').trim())
    if (node.tagName === 'meta' && attrs.name?.toLowerCase() === 'description') descriptions.push(attrs.content?.trim() || '')
    if (node.tagName === 'meta' && attrs.name?.toLowerCase() === 'robots' && /(?:^|[\s,])noindex(?:$|[\s,])/i.test(attrs.content || '')) noIndex = true
    if (node.tagName === 'meta' && attrs.property?.toLowerCase() === 'og:image') socialImages.push(attrs.content?.trim() || '')
    if (node.tagName === 'meta' && attrs.name?.toLowerCase() === 'twitter:image') twitterImages.push(attrs.content?.trim() || '')
    if (node.tagName === 'meta' && attrs['http-equiv']?.toLowerCase() === 'refresh') redirect = true
    if (node.tagName === 'link' && attrs.rel?.split(/\s+/).includes('canonical')) canonicals.push(attrs.href?.trim() || '')
    if (node.tagName === 'meta' && attrs.property?.toLowerCase() === 'og:url') socialUrls.push(attrs.content?.trim() || '')
    if (node.tagName === 'link' && attrs.rel?.split(/\s+/).includes('icon') && attrs.href) favicons++
    if (node.tagName === 'main' || attrs.role?.toLowerCase().split(/\s+/).includes('main')) mainLandmarks++
  })
  if (redirect) { redirects++; continue }
  checked++
  const missing = []
  if (titles.length !== 1 || !titles[0]) missing.push('one nonempty title')
  if (descriptions.length !== 1 || !descriptions[0]) missing.push('one nonempty description')
  if (canonicals.length !== 1 || !canonicals[0]) missing.push('one canonical URL')
  if (socialUrls.length !== 1 || !socialUrls[0]) missing.push('one Open Graph URL')
  for (const [label, value] of [['canonical URL', canonicals[0]], ['Open Graph URL', socialUrls[0]]]) {
    if (!value) continue
    try {
      const url = new URL(value)
      if (url.protocol !== 'https:') missing.push(`HTTPS ${label}`)
      if (/(?:^|\.)wordpress-1565623-6085193\.cloudwaysapps\.com$/i.test(url.hostname)) missing.push(`${label} on retired WordPress host`)
    } catch {
      missing.push(`valid absolute ${label}`)
    }
  }
  if (canonicals.length === 1 && socialUrls.length === 1 && canonicals[0] && socialUrls[0] && canonicals[0] !== socialUrls[0]) missing.push('matching canonical and Open Graph URLs')
  if (!favicons) missing.push('favicon')
  if (mainLandmarks !== 1) missing.push('one main landmark')
  if (socialImages.length !== 1 || !socialImages[0]) missing.push('one nonempty Open Graph image')
  if (twitterImages.length !== 1 || !twitterImages[0]) missing.push('one nonempty Twitter image')
  for (const image of new Set([...socialImages, ...twitterImages].filter(Boolean))) {
    let url
    try {
      url = new URL(image)
    } catch {
      missing.push('valid social image URL')
      continue
    }
    if (url.protocol !== 'https:') { missing.push('HTTPS social image URL'); continue }
    if (/wordpress-1565623-6085193\.cloudwaysapps\.com$/i.test(url.hostname)) { missing.push('social image on retired WordPress host'); continue }
    if (url.hostname === 'digitalcommand.co' || url.hostname === 'www.digitalcommand.co') {
      try {
        const target = resolve(root, `.${decodeURIComponent(url.pathname)}`)
        if (!target.startsWith(`${root}/`) || !(await stat(target)).isFile()) missing.push(`missing local social image: ${url.pathname}`)
      } catch {
        missing.push(`missing local social image: ${url.pathname}`)
      }
    }
  }
  if (missing.length) problems.push({ file: file.slice(root.length + 1), missing })
  if (!noIndex && descriptions.length === 1 && descriptions[0]) {
    const description = descriptions[0].replace(/\s+/g, ' ').toLowerCase()
    const previous = indexableDescriptions.get(description)
    if (previous) problems.push({ file: file.slice(root.length + 1), missing: [`unique description (also used by ${previous})`] })
    else indexableDescriptions.set(description, file.slice(root.length + 1))
  }
}

console.log(`Checked metadata and main landmarks on ${checked} content pages; skipped ${redirects} redirect pages.`)
for (const problem of problems) console.error(`${problem.file}: ${problem.missing.join(', ')}`)
if (problems.length) process.exitCode = 1
