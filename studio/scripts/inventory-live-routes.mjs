import { readFile, stat, writeFile } from 'node:fs/promises'
import { resolve, sep } from 'node:path'
import { JSDOM } from 'jsdom'
import { CORE_PAGE_PATHS, SNAPSHOT_PAGE_PATHS, normalizeSitePath } from '../../web/src/lib/paths.ts'

// Read-only route inventory for a normal Sanity-backed build. This does not
// create, update, or publish documents and never writes the token to the report.
const project = process.env.SANITY_STUDIO_PROJECT_ID
const dataset = process.env.SANITY_STUDIO_DATASET
const token = process.env.SANITY_API_TOKEN
if (project !== 'qkuizxl3' || dataset !== 'production' || !token) throw new Error('Expected the existing read token for qkuizxl3 / production.')
const query = `{
  "documentCount": count(*[]),
  "documents": *[_type in ["post", "marketingPage"] && defined(path)]{_id, _type, path},
  "categories": *[_type == "category" && defined(path)]{path},
  "coreReplacements": *[_type == "marketingPage" && renderAsCorePage == true]{path}
}`
const endpoint = `https://${project}.api.sanity.io/v2021-06-07/data/query/${dataset}?perspective=published&query=${encodeURIComponent(query)}`
const response = await fetch(endpoint, { headers: { Authorization: `Bearer ${token}` } })
if (!response.ok) throw new Error(`Sanity read failed with HTTP ${response.status}.`)
const result = (await response.json()).result
if (!result || !Array.isArray(result.documents) || !Array.isArray(result.categories) || !Array.isArray(result.coreReplacements)) throw new Error('Unexpected Sanity response.')
const dist = resolve(import.meta.dirname, '../../web/dist')
const snapshot = new Set(SNAPSHOT_PAGE_PATHS)
const core = new Set(CORE_PAGE_PATHS)
const replacements = new Set(result.coreReplacements.map(page => normalizeSitePath(page.path)))
const routes = result.documents.filter(document => !core.has(normalizeSitePath(document.path)))
const seen = new Set()
const groups = { post: [], marketingPage: [] }
for (const document of routes) {
  const path = normalizeSitePath(document.path)
  if (path !== document.path || seen.has(path) || !groups[document._type]) throw new Error(`Invalid or duplicate Sanity route: ${path}`)
  seen.add(path)
  const file = resolve(dist, `.${decodeURIComponent(path)}`, 'index.html')
  if (!file.startsWith(`${dist}${sep}`) || !(await stat(file)).isFile()) throw new Error(`Missing generated route: ${path}`)
  const html = new JSDOM(await readFile(file, 'utf8')).window.document
  const expectedClass = document._type === 'post' ? '.content-page.blog-post' : '.content-page.marketing-page'
  if (!html.querySelector(expectedClass)) throw new Error(`Generated route does not use the expected Sanity template: ${path}`)
  const noIndex = /(?:^|[\s,])noindex(?:$|[\s,])/i.test(html.querySelector('meta[name="robots"]')?.getAttribute('content') || '')
  groups[document._type].push({ path, noIndex })
}
for (const category of result.categories) {
  const path = normalizeSitePath(category.path)
  const file = resolve(dist, `.${decodeURIComponent(path)}`, 'index.html')
  if (!file.startsWith(`${dist}${sep}`) || !(await stat(file)).isFile()) throw new Error(`Missing category archive: ${path}`)
}
for (const path of replacements) if (!snapshot.has(path)) throw new Error(`Unexpected core replacement path: ${path}`)
const format = entries => entries.sort((a, b) => a.path.localeCompare(b.path)).map(entry => `- \`${entry.path}\`${entry.noIndex ? ' (noindex)' : ''}`).join('\n')
const categories = result.categories.map(category => ({ path: category.path })).sort((a, b) => a.path.localeCompare(b.path))
const report = `# Sanity route inventory\n\nGenerated ${new Date().toISOString()} from the published perspective of project \`${project}\`, dataset \`${dataset}\`. Route presence and template classes were checked against the local Astro output. Run this inventory immediately after a normal Sanity-backed build; it does not independently detect the build source or compare document revisions. It is a point-in-time inventory, not a deployment or visual-fidelity check.\n\nThe query returned **${result.documentCount} documents**: **${groups.post.length} routable posts** and **${groups.marketingPage.length} routable marketing pages** below. The 17 snapshot-backed core paths have ${replacements.size} explicitly enabled published replacements; the remainder render from saved WordPress snapshots with renderer fixes. Local Academy and replacement candidates are not published.\n\nThe blog index and its paginated archives read Sanity posts. The category paths below read Sanity category membership; an additional uncategorized fallback is supplied by Astro. Author and tag archives combine Sanity content with saved WordPress archive associations.\n\n## Marketing pages\n\n${format(groups.marketingPage)}\n\n## Blog posts\n\n${format(groups.post)}\n\n## Sanity categories\n\n${format(categories)}\n`
await writeFile(resolve(import.meta.dirname, '../../docs/SANITY_ROUTES.md'), report)
console.log(`Checked ${groups.post.length} post routes, ${groups.marketingPage.length} marketing routes, and ${categories.length} category paths. Wrote docs/SANITY_ROUTES.md.`)
