import { createHash } from 'node:crypto'
import { readFile, readdir } from 'node:fs/promises'
import { resolve } from 'node:path'

// Read-only check. Draft visibility depends on the configured robot's access.
const root = resolve(import.meta.dirname, '../..')
const directory = resolve(root, 'migration/sanity/landing')
const manifest = JSON.parse(await readFile(resolve(root, 'migration/sanity/landing-source-revisions.json'), 'utf8'))
const project = process.env.SANITY_STUDIO_PROJECT_ID
const dataset = process.env.SANITY_STUDIO_DATASET
const token = process.env.SANITY_API_TOKEN
if (project !== 'qkuizxl3' || dataset !== 'production' || !token || manifest.projectId !== project || manifest.dataset !== dataset) throw new Error('Expected the existing Studio read token for qkuizxl3 / production.')
const files = (await readdir(directory)).filter(name => name.endsWith('.json')).sort()
const recorded = new Map(manifest.sources.map(source => [source.file, source]))
const errors = []
if (new Set(recorded.keys()).size !== manifest.sources.length) throw new Error('Duplicate source records in the revision manifest.')
for (const name of recorded.keys()) if (!files.includes(name)) errors.push(`${name}: recorded candidate is missing`)
const candidates = []
for (const file of files) {
  const candidate = JSON.parse(await readFile(resolve(directory, file), 'utf8'))
  const source = recorded.get(file)
  if (!source || candidate._id !== `drafts.${source.id}` || candidate.path !== source.path || candidate._type !== 'marketingPage') errors.push(`${file}: candidate does not match its source record`)
  else candidates.push({ file, candidate, source })
}
const ids = candidates.map(({ source }) => source.id)
const query = '*[_type == "marketingPage" && (_id in $ids || _id in $draftIds)]{_id,_rev,path,legacyHtml,body,sections}'
const endpoint = `https://${project}.api.sanity.io/v2021-06-07/data/query/${dataset}?perspective=raw&query=${encodeURIComponent(query)}&$ids=${encodeURIComponent(JSON.stringify(ids))}&$draftIds=${encodeURIComponent(JSON.stringify(ids.map(id => `drafts.${id}`)))}`
const response = await fetch(endpoint, { headers: { Authorization: `Bearer ${token}` } })
if (!response.ok) throw new Error(`Sanity read failed with HTTP ${response.status}`)
const documents = (await response.json()).result
const byId = new Map(documents.map(document => [document._id, document]))
for (const { file, candidate, source } of candidates) {
  const published = byId.get(source.id)
  if (!published || published.path !== source.path) { errors.push(`${file}: published source is missing or its path changed`); continue }
  if (published._rev !== source.revision || typeof published.legacyHtml !== 'string' || createHash('sha256').update(published.legacyHtml).digest('hex') !== source.htmlSha256) errors.push(`${file}: published source changed; regenerate or review the candidate`)
  if (published.body?.length || published.sections?.length) errors.push(`${file}: published source already has structured content`)
  if (byId.has(candidate._id)) errors.push(`${file}: a visible draft exists; review it before copying`)
}
console.log(`Checked ${candidates.length} local landing candidates against ${project} / ${dataset}: ${errors.length} issue(s). Draft visibility depends on the robot's permissions.`)
for (const error of errors) console.error(error)
if (errors.length) process.exitCode = 1
