import { readdir, stat } from 'node:fs/promises'
import { join, resolve } from 'node:path'

// Railway Websites static-release limits, checked against uncompressed files.
const root = resolve(import.meta.dirname, '../dist')
const fileLimit = 25 * 1024 * 1024
const releaseLimit = 1024 * 1024 * 1024
let count = 0
let bytes = 0
let largest = { path: '', bytes: 0 }
const oversized = []
async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = join(directory, entry.name)
    if (entry.isDirectory()) await walk(file)
    else if (entry.isFile()) {
      const size = (await stat(file)).size
      count++
      bytes += size
      if (size > largest.bytes) largest = { path: file.slice(root.length + 1), bytes: size }
      if (size > fileLimit) oversized.push({ path: file.slice(root.length + 1), bytes: size })
    } else throw new Error(`Unexpected non-file in static output: ${file.slice(root.length + 1)}`)
  }
}
await walk(root)
console.log(`Railway output: ${count} files, ${(bytes / 1024 / 1024).toFixed(1)} MiB total; largest ${(largest.bytes / 1024 / 1024).toFixed(1)} MiB (${largest.path}).`)
for (const file of oversized) console.error(`Exceeds 25 MiB Railway file limit: ${file.path}`)
if (bytes > releaseLimit) console.error('Exceeds 1 GiB Railway static-release limit.')
if (oversized.length || bytes > releaseLimit) process.exitCode = 1
