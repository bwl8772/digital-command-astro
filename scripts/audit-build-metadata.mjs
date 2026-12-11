import { readFile, readdir } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { parse } from '../web/node_modules/parse5/dist/index.js'

const root = resolve(import.meta.dirname, '../web/dist')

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
let checked = 0
let redirects = 0
for (const file of await htmlFiles(root)) {
  const document = parse(await readFile(file, 'utf8'))
  const titles = []
  const descriptions = []
  let canonicals = 0
  let favicons = 0
  let redirect = false
  walk(document, (node) => {
    const attrs = Object.fromEntries((node.attrs || []).map(({ name, value }) => [name, value]))
    if (node.tagName === 'title') titles.push((node.childNodes || []).map((child) => child.value || '').join('').trim())
    if (node.tagName === 'meta' && attrs.name?.toLowerCase() === 'description') descriptions.push(attrs.content?.trim() || '')
    if (node.tagName === 'meta' && attrs['http-equiv']?.toLowerCase() === 'refresh') redirect = true
    if (node.tagName === 'link' && attrs.rel === 'canonical' && attrs.href) canonicals++
    if (node.tagName === 'link' && attrs.rel?.split(/\s+/).includes('icon') && attrs.href) favicons++
  })
  if (redirect) { redirects++; continue }
  checked++
  const missing = []
  if (titles.length !== 1 || !titles[0]) missing.push('one nonempty title')
  if (descriptions.length !== 1 || !descriptions[0]) missing.push('one nonempty description')
  if (canonicals !== 1) missing.push('one canonical URL')
  if (!favicons) missing.push('favicon')
  if (missing.length) problems.push({ file: file.slice(root.length + 1), missing })
}

console.log(`Checked metadata on ${checked} content pages; skipped ${redirects} redirect pages.`)
for (const problem of problems) console.error(`${problem.file}: ${problem.missing.join(', ')}`)
if (problems.length) process.exitCode = 1
