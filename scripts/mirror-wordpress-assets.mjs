import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, extname, join, resolve } from 'node:path'
import { parse } from '../web/node_modules/parse5/dist/index.js'

// Run after a Sanity-backed Astro build. Mirrors assets used by the built pages,
// follows CSS url() references, and rewrites mirrored CSS to use local copies.
// Downloads never overwrite existing files; mirrored stylesheets are rewritten.
const root = resolve(import.meta.dirname, '..')
const dist = join(root, 'web/dist')
const publicRoot = join(root, 'web/public')
const origin = 'https://digitalcommand.co'
const validExtension = /\.(?:css|woff2?|ttf|otf|eot|png|jpe?g|webp|gif|svg|ico|pdf|mp4|webm)$/i
const pending = new Map()
const results = []

function destinationFor(path) {
  const segments = path.split('/').map((segment) => decodeURIComponent(segment))
  if (segments.some((segment) => segment === '..' || segment === '.' || segment.includes('/') || segment.includes('\\'))) {
    throw new Error(`Unsafe asset path: ${path}`)
  }
  return join(publicRoot, ...segments)
}

function add(value, base = origin) {
  if (!value || /^(?:data:|#)/i.test(value)) return
  try {
    const url = new URL(value.replaceAll('&amp;', '&'), base)
    if (!['digitalcommand.co', 'www.digitalcommand.co'].includes(url.hostname)) return
    if (!/^\/wp-(?:content|includes)\//.test(url.pathname) || !validExtension.test(url.pathname)) return
    if (!pending.has(url.pathname)) pending.set(url.pathname, url.href)
  } catch { /* Ignore non-URL CSS values. */ }
}

function collectText(text, base) {
  for (const match of text.matchAll(/https?:\/\/(?:www\.)?digitalcommand\.co\/wp-(?:content|includes)\/[^\s"'<>\\)]+/gi)) add(match[0], base)
  for (const match of text.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) add(match[1].trim(), base)
  for (const match of text.matchAll(/@import\s+["']([^"']+)["']/gi)) add(match[1], base)
}

function walk(node) {
  if (node.tagName) {
    for (const { name, value } of node.attrs || []) {
      if (['src', 'href', 'data-src', 'poster'].includes(name)) add(value)
      if (['srcset', 'data-srcset'].includes(name)) for (const item of value.split(',')) add(item.trim().split(/\s+/)[0])
      if (name === 'style' || name.startsWith('data-bg')) collectText(value, origin)
    }
  }
  if (node.nodeName === '#text' && node.parentNode?.tagName === 'style') collectText(node.value, origin)
  for (const child of node.childNodes || []) walk(child)
}

async function collectHtml(directory) {
  for (const entry of await (await import('node:fs/promises')).readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) await collectHtml(path)
    else if (entry.name.endsWith('.html')) walk(parse(await readFile(path, 'utf8')))
  }
}

await collectHtml(dist)
const visited = new Set()
while ([...pending.keys()].some((path) => !visited.has(path))) {
  const batch = [...pending].filter(([path]) => !visited.has(path)).slice(0, 5)
  await Promise.all(batch.map(async ([path, url]) => {
    visited.add(path)
    const destination = destinationFor(path)
    try {
      let data
      try {
        data = await readFile(destination)
      } catch (error) {
        if (error.code !== 'ENOENT') throw error
        const response = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(20000) })
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        const contentType = response.headers.get('content-type') || ''
        if (contentType.includes('text/html')) throw new Error('received HTML instead of an asset')
        data = Buffer.from(await response.arrayBuffer())
        await mkdir(dirname(destination), { recursive: true })
        await writeFile(destination, data, { flag: 'wx' })
      }
      if (extname(path).toLowerCase() === '.css') collectText(data.toString('utf8'), url)
      results.push({ path, source: url, bytes: data.length, sha256: createHash('sha256').update(data).digest('hex') })
    } catch (error) {
      results.push({ path, source: url, error: error.message })
    }
  }))
  if (visited.size % 50 === 0) console.log(`Checked ${visited.size} assets; ${pending.size} discovered.`)
}

results.sort((a, b) => a.path.localeCompare(b.path))
const available = new Set(results.filter((item) => !item.error).map((item) => item.path))
for (const item of results.filter((record) => !record.error && extname(record.path).toLowerCase() === '.css')) {
  const file = destinationFor(item.path)
  const css = await readFile(file, 'utf8')
  const rewrite = (value) => {
    if (!value || /^(?:data:|#)/i.test(value)) return value
    try {
      const url = new URL(value, item.source)
      if (!['digitalcommand.co', 'www.digitalcommand.co'].includes(url.hostname)) return value
      if (url.pathname.replace(/\/{2,}/g, '/') === '/wp-content/plugins/gum-elementor-addon/css/owl.video.play.png') return '/images/video-play.svg'
      if (!/^\/wp-(?:content|includes)\//.test(url.pathname)) return value
      return available.has(url.pathname) ? `${url.pathname}${url.search}${url.hash}` : url.href
    } catch { return value }
  }
  const updated = css
    .replace(/url\(\s*(["']?)([^"')]+)\1\s*\)/gi, (_, quote, value) => `url(${quote}${rewrite(value.trim())}${quote})`)
    .replace(/(@import\s+)(["'])([^"']+)\2/gi, (_, prefix, quote, value) => `${prefix}${quote}${rewrite(value)}${quote}`)
  if (updated !== css) await writeFile(file, updated)
  item.sha256 = createHash('sha256').update(updated).digest('hex')
  item.bytes = Buffer.byteLength(updated)
}
await writeFile(join(root, 'migration/inventory/wordpress-assets.json'), `${JSON.stringify(results, null, 2)}\n`)
// Railway builds from web/ and needs the refreshed path index bundled there.
await import('./build-web-migration-indexes.mjs')
const failed = results.filter((item) => item.error)
console.log(`Mirrored ${results.length - failed.length} assets; ${failed.length} unavailable.`)
for (const item of failed) console.error(`${item.path}: ${item.error}`)
if (failed.length) process.exitCode = 1
