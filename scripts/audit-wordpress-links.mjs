import { readFile, readdir } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { parse } from '../web/node_modules/parse5/dist/index.js'

const root = resolve(import.meta.dirname, '../web/dist')
const oldSite = /^(?:https?:)?\/\/(?:www\.)?(?:digitalcommand\.co|(?:learn\.)?wordpress-1565623-6085193\.cloudwaysapps\.com)(?:[/:?#]|$)/i
const oldOrigin = /(?:https?:)?\/\/(?:www\.)?(?:digitalcommand\.co|(?:learn\.)?wordpress-1565623-6085193\.cloudwaysapps\.com)(?:[/:?#]|$)/i

async function files(directory) {
  return (await Promise.all((await readdir(directory, { withFileTypes: true })).map((entry) => {
    const path = join(directory, entry.name)
    return entry.isDirectory() ? files(path) : /\.(?:html|css)$/i.test(entry.name) ? [path] : []
  }))).flat()
}

const issues = []
let checked = 0
for (const file of await files(root)) {
  const content = await readFile(file, 'utf8')
  checked++
  if (file.endsWith('.css')) {
    const css = content.replace(/\/\*[\s\S]*?\*\//g, '')
    for (const match of css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) {
      if (oldOrigin.test(match[1])) issues.push({ file, target: match[1] })
    }
    for (const match of css.matchAll(/@import\s+["']([^"']+)["']/gi)) {
      if (oldOrigin.test(match[1])) issues.push({ file, target: match[1] })
    }
    continue
  }
  const document = parse(content)
  function walk(node) {
    const attrs = Object.fromEntries((node.attrs || []).map(({ name, value }) => [name, value]))
    if (node.tagName === 'a' && attrs.href && oldSite.test(attrs.href)) issues.push({ file, target: attrs.href })
    if (node.tagName === 'a' && attrs.href?.trim() === '#') issues.push({ file, target: 'link has no destination (#)' })
    for (const key of ['src', 'srcset', 'data-src', 'data-srcset', 'data-bg-image', 'poster']) {
      if (attrs[key] && oldOrigin.test(attrs[key])) issues.push({ file, target: attrs[key] })
    }
    if (node.tagName === 'link' && attrs.rel?.split(/\s+/).includes('stylesheet') && attrs.href && oldOrigin.test(attrs.href)) {
      issues.push({ file, target: attrs.href })
    }
    if (attrs.style && oldOrigin.test(attrs.style)) issues.push({ file, target: attrs.style })
    if (node.nodeName === '#text' && node.parentNode?.tagName === 'style' && oldOrigin.test(node.value)) {
      issues.push({ file, target: 'inline stylesheet references an old WordPress asset' })
    }
    for (const child of node.childNodes || []) walk(child)
  }
  walk(document)
}

console.log(`Checked ${checked} generated HTML and CSS files for old WordPress links and assets.`)
for (const issue of issues) console.error(`${issue.file.slice(root.length + 1)}: ${issue.target}`)
if (issues.length) process.exitCode = 1
