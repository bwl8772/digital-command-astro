import { access, open, readFile, readdir, stat } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { parse } from 'parse5'

const root = resolve(import.meta.dirname, '../dist')
const oldSite = /^(?:https?:)?\/\/(?:www\.)?(?:digitalcommand\.co|(?:learn\.)?wordpress-1565623-6085193\.cloudwaysapps\.com)(?:[/:?#]|$)/i
const oldOrigin = /(?:https?:)?\/\/(?:www\.)?(?:digitalcommand\.co|(?:learn\.)?wordpress-1565623-6085193\.cloudwaysapps\.com)(?:[/:?#]|$)/i

async function files(directory) {
  return (await Promise.all((await readdir(directory, { withFileTypes: true })).map((entry) => {
    const path = join(directory, entry.name)
    return entry.isDirectory() ? files(path) : /\.(?:html|css)$/i.test(entry.name) ? [path] : []
  }))).flat()
}

const issues = []
const localAssets = new Map()
const localLinks = new Map()
const pageIds = new Map()
const anchorLinks = []
function collectLocalAssets(value, file) {
  for (const match of value.matchAll(/\/wp-(?:content|includes)\/[^\s,"')]+/gi)) {
    try {
      const path = decodeURIComponent(new URL(match[0], 'https://digitalcommand.co').pathname)
      if (!localAssets.has(path)) localAssets.set(path, file)
    } catch {
      issues.push({ file, target: `invalid local asset path: ${match[0]}` })
    }
  }
}
function collectAsset(value, file) {
  const candidate = value.trim()
  if (!candidate || candidate.startsWith('//') || candidate.startsWith('#') || /^(?:[a-z][a-z0-9+.-]*:|var\()/i.test(candidate)) return
  try {
    const base = new URL(file.slice(root.length), 'https://digitalcommand.co')
    const path = decodeURIComponent(new URL(candidate, base).pathname)
    if (!localAssets.has(path)) localAssets.set(path, file)
  } catch {
    issues.push({ file, target: `invalid local asset path: ${candidate}` })
  }
}
let checked = 0
for (const file of await files(root)) {
  const content = await readFile(file, 'utf8')
  checked++
  if (file.endsWith('.css')) {
    const css = content.replace(/\/\*[\s\S]*?\*\//g, '')
    for (const match of css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) {
      if (oldOrigin.test(match[1])) issues.push({ file, target: match[1] })
      else collectAsset(match[1], file)
    }
    for (const match of css.matchAll(/@import\s+["']([^"']+)["']/gi)) {
      if (oldOrigin.test(match[1])) issues.push({ file, target: match[1] })
      else collectAsset(match[1], file)
    }
    continue
  }
  const document = parse(content)
  const route = `/${file.slice(root.length + 1).replace(/index\.html$/, '').replace(/\.html$/, '')}`
  const ids = new Set()
  function walk(node) {
    const attrs = Object.fromEntries((node.attrs || []).map(({ name, value }) => [name, value]))
    if (attrs.id) ids.add(attrs.id)
    if (node.tagName === 'a' && attrs.name) ids.add(attrs.name)
    if (node.tagName === 'a' && attrs.href && oldSite.test(attrs.href)) issues.push({ file, target: attrs.href })
    // Embeds and form controls can navigate or load content without an <a> or
    // <img>. Catch the retired origins there as well as in ordinary links.
    for (const [tag, attribute] of [['object', 'data'], ['form', 'action'], ['button', 'formaction'], ['input', 'formaction'], ['use', 'href']]) {
      if (node.tagName === tag && attrs[attribute] && oldOrigin.test(attrs[attribute])) issues.push({ file, target: attrs[attribute] })
    }
    if (node.tagName === 'link' && attrs.href && !/\b(?:canonical|stylesheet)\b/i.test(attrs.rel || '') && oldOrigin.test(attrs.href)) issues.push({ file, target: attrs.href })
    if (node.tagName === 'a' && attrs.href?.trim() === '#') issues.push({ file, target: 'link has no destination (#)' })
    if (node.tagName === 'a' && /^(?:mailto|tel):(?:\s|%20)/i.test(attrs.href || '')) issues.push({ file, target: `contact link begins with whitespace: ${attrs.href}` })
    if (node.tagName === 'a' && attrs.href && attrs.href !== '#') {
      try {
        const url = new URL(attrs.href, `https://digitalcommand.co${route}`)
        if (url.origin === 'https://digitalcommand.co') {
          const path = decodeURIComponent(url.pathname)
          if (!attrs.href.startsWith('#') && !localLinks.has(path)) localLinks.set(path, file)
          const fragment = decodeURIComponent(url.hash.slice(1))
          if (fragment && fragment !== 'top' && !fragment.startsWith('elementor-action:') && !fragment.startsWith(':~:text=')) anchorLinks.push({ file, path, fragment })
        }
      } catch {
        issues.push({ file, target: `invalid link: ${attrs.href}` })
      }
    }
    for (const key of ['src', 'srcset', 'data-src', 'data-srcset', 'data-bg-image', 'poster']) {
      if (attrs[key] && oldOrigin.test(attrs[key])) issues.push({ file, target: attrs[key] })
      if (attrs[key]) collectLocalAssets(attrs[key], file)
      if (attrs[key] && ['img', 'source', 'video', 'audio', 'track', 'script'].includes(node.tagName)) {
        if (key.includes('srcset')) {
          // A data URL may itself contain commas; it is embedded rather than a file.
          if (!/^\s*data:/i.test(attrs[key])) for (const entry of attrs[key].split(',')) collectAsset(entry.trim().split(/\s+/)[0], file)
        } else collectAsset(attrs[key], file)
      }
    }
    if (node.tagName === 'link' && attrs.rel?.split(/\s+/).includes('stylesheet') && attrs.href && oldOrigin.test(attrs.href)) {
      issues.push({ file, target: attrs.href })
    }
    if (node.tagName === 'link' && attrs.rel?.split(/\s+/).includes('stylesheet') && attrs.href?.startsWith('/wp-')) collectLocalAssets(attrs.href, file)
    if (node.tagName === 'link' && /(?:^|\s)(?:stylesheet|icon|preload)(?:\s|$)/i.test(attrs.rel || '') && attrs.href) collectAsset(attrs.href, file)
    if (attrs.style && oldOrigin.test(attrs.style)) issues.push({ file, target: attrs.style })
    if (attrs.style) collectLocalAssets(attrs.style, file)
    if (attrs.style) for (const match of attrs.style.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) collectAsset(match[1], file)
    if (node.nodeName === '#text' && node.parentNode?.tagName === 'style' && oldOrigin.test(node.value)) {
      issues.push({ file, target: 'inline stylesheet references an old WordPress asset' })
    }
    if (node.nodeName === '#text' && node.parentNode?.tagName === 'style') {
      collectLocalAssets(node.value, file)
      for (const match of node.value.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) collectAsset(match[1], file)
    }
    for (const child of node.childNodes || []) walk(child)
  }
  walk(document)
  pageIds.set(file, ids)
}

for (const [path, file] of localAssets) {
  const target = resolve(root, `.${path}`)
  if (!target.startsWith(`${root}/`)) {
    issues.push({ file, target: `invalid local asset path: ${path}` })
    continue
  }
  try { await access(target) }
  catch { issues.push({ file, target: `missing local asset: ${path}` }) }
}

for (const [path, file] of localLinks) {
  const relative = path.replace(/^\/+/, '').replace(/\/+$/, '')
  const candidates = [resolve(root, relative), resolve(root, relative, 'index.html'), resolve(root, `${relative}.html`)]
  let found = false
  let foundFile = ''
  for (const candidate of candidates) {
    if (!candidate.startsWith(`${root}/`)) continue
    try {
      if ((await stat(candidate)).isFile()) { found = true; foundFile = candidate; break }
    } catch { /* Try the next static-host path form. */ }
  }
  if (!found) issues.push({ file, target: `missing local link: ${path}` })
  else if (/\.pdf$/i.test(path)) {
    const handle = await open(foundFile, 'r')
    try {
      const size = (await handle.stat()).size
      const header = Buffer.alloc(Math.min(5, size))
      const trailer = Buffer.alloc(Math.min(2048, size))
      await handle.read(header, 0, header.length, 0)
      await handle.read(trailer, 0, trailer.length, size - trailer.length)
      if (header.toString('ascii') !== '%PDF-' || !trailer.includes(Buffer.from('%%EOF'))) issues.push({ file, target: `invalid or truncated PDF: ${path}` })
    } finally { await handle.close() }
  }
}

for (const { file, path, fragment } of anchorLinks) {
  const relative = path.replace(/^\/+/, '').replace(/\/+$/, '')
  const candidates = [resolve(root, relative, 'index.html'), resolve(root, `${relative}.html`), resolve(root, relative)]
  const target = candidates.find(candidate => pageIds.has(candidate))
  if (target && !pageIds.get(target).has(fragment)) issues.push({ file, target: `missing anchor: ${path}#${fragment}` })
}

console.log(`Checked ${checked} generated HTML and CSS files, ${localAssets.size} local assets, ${localLinks.size} local link paths, and ${anchorLinks.length} section links.`)
for (const issue of issues) console.error(`${issue.file.slice(root.length + 1)}: ${issue.target}`)
if (issues.length) process.exitCode = 1
