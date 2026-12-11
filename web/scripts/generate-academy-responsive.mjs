import { mkdir, readdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import sharp from 'sharp'

// Keep source covers untouched; generate lossless WebP at mobile and original widths.
const files = [
  '147b872b345cd49c2414b2ea83565ca2.png',
  '68f0af87322b9b92c9aef1bd85c03847.png',
  'a10f798c86fdc07b96b25f9bbaa68494.png',
]
const sourceDirectory = resolve(import.meta.dirname, '../public/academy-assets')
const outputDirectory = resolve(sourceDirectory, 'responsive')
await mkdir(outputDirectory, { recursive: true })
const dimensions = {}
for (const entry of await readdir(sourceDirectory, { withFileTypes: true })) {
  if (!entry.isFile() || !/\.(?:png|jpe?g|webp)$/i.test(entry.name)) continue
  const { width, height } = await sharp(resolve(sourceDirectory, entry.name)).metadata()
  if (!width || !height) throw new Error(`Missing dimensions for ${entry.name}`)
  dimensions[`/academy-assets/${entry.name}`] = { width, height }
}
const manifest = {}
for (const file of files) {
  const source = resolve(sourceDirectory, file)
  const { width } = await sharp(source).metadata()
  if (!width || width <= 640) throw new Error(`Unexpected source width for ${file}`)
  const candidates = []
  for (const targetWidth of [640, width]) {
    const name = `${file.replace(/\.png$/, '')}-${targetWidth}.webp`
    const info = await sharp(source).resize({ width: targetWidth, withoutEnlargement: true }).webp({ lossless: true, effort: 4 }).toFile(resolve(outputDirectory, name))
    candidates.push({ src: `/academy-assets/responsive/${name}`, width: info.width })
  }
  manifest[`/academy-assets/${file}`] = candidates
}
await writeFile(resolve(import.meta.dirname, '../src/content/academy-responsive-images.json'), `${JSON.stringify(manifest, null, 2)}\n`)
await writeFile(resolve(import.meta.dirname, '../src/content/academy-image-dimensions.json'), `${JSON.stringify(dimensions, null, 2)}\n`)
console.log(`Generated responsive versions of ${files.length} Academy covers and indexed ${Object.keys(dimensions).length} image dimensions.`)
