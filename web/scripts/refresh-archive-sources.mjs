import { readFile, readdir, writeFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { parse } from 'parse5'

// Run after a normal Sanity-backed build, then rebuild to generate new sizes.
const root = resolve(import.meta.dirname, '..')
const dist = resolve(root, 'dist')
const sources = new Set()
async function walkDirectory(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = join(directory, entry.name)
    if (entry.isDirectory()) await walkDirectory(file)
    else if (entry.name === 'index.html' && /\/(?:blog|author|category|tag)\//.test(file)) {
      const document = parse(await readFile(file, 'utf8'))
      function walk(node, inCard = false) {
        const attrs = Object.fromEntries((node.attrs || []).map(({ name, value }) => [name, value]))
        const card = inCard || (node.tagName === 'a' && (attrs.class || '').split(/\s+/).includes('post-card-image'))
        if (card && node.tagName === 'img' && attrs.src?.startsWith('/wp-content/')) sources.add(attrs.src)
        for (const child of node.childNodes || []) walk(child, card)
      }
      walk(document)
    }
  }
}
await walkDirectory(dist)
if (!sources.size) throw new Error('No local archive card images found; build the Sanity site before refreshing.')
await writeFile(resolve(root, 'src/content/archive-image-sources.json'), `${JSON.stringify([...sources].sort(), null, 2)}\n`)
console.log(`Indexed ${sources.size} local archive images. Rebuild to generate their responsive versions.`)
