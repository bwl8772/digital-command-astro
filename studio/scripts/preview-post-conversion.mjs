import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { convertLegacyPost } from '../lib/convert-legacy-post.mjs'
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
const draftIds = new Set(visibleDrafts.map(draft => draft._id.slice('drafts.'.length)))
const excluded = posts.filter(post => draftIds.has(post._id) || (Array.isArray(post.body) && post.body.length))
const results = posts.filter(post => !draftIds.has(post._id) && (!Array.isArray(post.body) || !post.body.length)).map(post => {
  if (typeof post.legacyHtml !== 'string' || !post.path) throw new Error(`Missing imported HTML or path in ${post._id}`)
  const { warnings, body } = convertLegacyPost(post.legacyHtml, html => new JSDOM(html).window.document)
  return { id: post._id, path: post.path, ...(post._rev ? { sourceRevision: post._rev } : {}), sourceHtmlSha256: createHash('sha256').update(post.legacyHtml).digest('hex'), warnings, body }
})

await writeFile(destination, `${JSON.stringify({ source: live ? 'Sanity qkuizxl3 / production, published posts' : 'Saved WordPress export; not live Sanity content', generatedAt: new Date().toISOString(), visibleDraftCount: live ? visibleDrafts.length : null, excluded: excluded.map(post => ({ id: post._id, path: post.path, reason: draftIds.has(post._id) ? 'A visible draft exists' : 'Already has structured body content' })), posts: results }, null, 2)}\n`, { flag: 'wx' })
const needsReview = results.filter(result => result.warnings.length)
console.log(`Prepared ${results.length} local previews; ${excluded.length} posts with visible drafts or structured content excluded; ${needsReview.length} have automated warnings. Every preview still needs editorial and visual review.`)
if (live) console.log(`Visible post drafts: ${visibleDrafts.length}. Visibility depends on the robot's permissions.`)
for (const result of needsReview) console.log(`${result.path}: ${result.warnings.join('; ')}`)
