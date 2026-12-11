import { createHash } from 'node:crypto'
import { mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises'
import { resolve, sep } from 'node:path'
import sharp from 'sharp'

// Generate lossless, proportional WebP card images from the local mirror.
// Originals remain the fallback, including for new Sanity images not yet listed.
const root = resolve(import.meta.dirname, '..')
const publicRoot = resolve(root, 'public')
const output = resolve(publicRoot, 'archive-responsive/v1')
const sources = JSON.parse(await readFile(resolve(root, 'src/content/archive-image-sources.json'), 'utf8'))
if (!Array.isArray(sources) || new Set(sources).size !== sources.length) throw new Error('Invalid archive image source list')
await mkdir(output, { recursive: true })
const manifest = {}
for (const source of sources) {
  if (typeof source !== 'string' || !source.startsWith('/wp-content/')) throw new Error(`Invalid archive image path: ${source}`)
  const path = resolve(publicRoot, `.${decodeURIComponent(source)}`)
  if (!path.startsWith(`${publicRoot}${sep}`)) throw new Error(`Archive image escapes public directory: ${source}`)
  const file = await stat(path)
  const { width, height } = await sharp(path).metadata()
  if (!width || !height) throw new Error(`Archive image has no dimensions: ${source}`)
  const key = encodeURI(decodeURI(source))
  const id = createHash('sha256').update(key).digest('hex').slice(0, 20)
  const variants = []
  for (const targetWidth of [...new Set([Math.min(480, width), Math.min(960, width)])]) {
    const filename = `${id}-${targetWidth}.webp`
    const destination = resolve(output, filename)
    const cached = await stat(destination).catch(() => null)
    if (!cached || cached.mtimeMs < file.mtimeMs) {
      const buffer = await sharp(path).resize({ width: targetWidth, withoutEnlargement: true }).webp({ lossless: true, effort: 4 }).toBuffer()
      const temporary = `${destination}.${process.pid}.tmp`
      await writeFile(temporary, buffer)
      await rename(temporary, destination)
    }
    variants.push({ src: `/archive-responsive/v1/${filename}`, width: targetWidth })
  }
  manifest[key] = { width, height, variants }
}
await writeFile(resolve(root, 'src/content/archive-responsive-images.json'), `${JSON.stringify(manifest, null, 2)}\n`)
console.log(`Prepared responsive images for ${sources.length} archive sources.`)
