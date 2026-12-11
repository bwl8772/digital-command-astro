import { readFile, readdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const directory = resolve(root, 'migration/wordpress-export/posts')
const tags = new Map()
const authors = new Map()
for (const file of (await readdir(directory)).filter(name => name.endsWith('.json')).sort()) {
  const record = JSON.parse(await readFile(resolve(directory, file), 'utf8'))
  const id = record.post?.id
  if (typeof id !== 'number') continue
  for (const tag of record.terms?.post_tag || []) {
    const entry = tags.get(tag.id) || { title: tag.name, path: `/tag/${tag.slug}`, wordpressIds: [] }
    entry.wordpressIds.push(id)
    tags.set(tag.id, entry)
  }
  if (record.author?.slug) {
    const author = record.author
    const entry = authors.get(author.id) || { title: author.name, path: `/author/${author.slug}`, wordpressIds: [], authorRef: `wordpress.author.${author.id}` }
    entry.wordpressIds.push(id)
    authors.set(author.id, entry)
  }
}
if (!tags.has(42)) tags.set(42, { title: 'More Tangle', path: '/tag/more-tangle', wordpressIds: [] })
if (!authors.has(10)) authors.set(10, { title: 'darshan development', path: '/author/darshandevelopment', wordpressIds: [], authorRef: 'wordpress.author.10' })
if (!authors.has(8)) authors.set(8, { title: 'Digital Command Tech Help', path: '/author/tech_support', wordpressIds: [], authorRef: 'wordpress.author.8' })
const assets = JSON.parse(await readFile(resolve(root, 'migration/inventory/wordpress-assets.json'), 'utf8'))
const paths = [...new Set(assets.filter(item => !item.error).map(item => item.path))].sort()
await writeFile(resolve(root, 'web/src/content/wordpress-archives.json'), `${JSON.stringify({ tags: [...tags.values()], authors: [...authors.values()] }, null, 2)}\n`)
await writeFile(resolve(root, 'web/src/content/wordpress-asset-paths.json'), `${JSON.stringify(paths, null, 2)}\n`)
console.log(`Prepared ${tags.size} tag archives, ${authors.size} author archives, and ${paths.length} asset paths for the web-only build.`)
