import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

// One source of truth: Astro's fallback pages and Railway's edge redirects
// use the same paths, destinations, and HTTP status codes.
const root = resolve(import.meta.dirname, '..')
const config = JSON.parse(await readFile(resolve(root, 'vercel.json'), 'utf8'))
if (!Array.isArray(config.redirects)) throw new Error('Expected redirect rules in vercel.json')
const seen = new Set()
const lines = config.redirects.map(({ source, destination, statusCode }) => {
  if (typeof source !== 'string' || !/^\/(?!\/)[^\s?#]*$/.test(source) || seen.has(source)) throw new Error(`Invalid or duplicate redirect source: ${source}`)
  if (typeof destination !== 'string' || /\s/.test(destination) || !/^(?:\/(?!\/)|https:\/\/)/.test(destination)) throw new Error(`Invalid redirect destination for ${source}`)
  if (destination.startsWith('https://')) {
    let url
    try { url = new URL(destination) } catch { throw new Error(`Invalid redirect destination for ${source}`) }
    if (!url.hostname || url.username || url.password) throw new Error(`Invalid redirect destination for ${source}`)
  }
  if (/wordpress-1565623-6085193\.cloudwaysapps\.com/i.test(destination)) throw new Error(`Retired WordPress destination for ${source}`)
  if (![301, 302, 303, 307, 308].includes(statusCode)) throw new Error(`Invalid redirect status for ${source}`)
  seen.add(source)
  // Force the edge rule over Astro's static HTML fallback at the same path.
  return `${source} ${destination} ${statusCode}!`
})
await writeFile(resolve(root, 'dist/_redirects'), `# Generated from web/vercel.json; do not edit this output file.\n${lines.join('\n')}\n`)
console.log(`Generated ${lines.length} Railway redirect rules.`)
