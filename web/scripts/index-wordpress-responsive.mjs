import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import sharp from 'sharp'

// Index existing, proportional WordPress sizes only. The originals are untouched.
const root = resolve(import.meta.dirname, '..')
const paths = JSON.parse(await readFile(resolve(root, 'src/content/wordpress-asset-paths.json'), 'utf8'))
const available = new Set(paths)
const groups = new Map()
for (const path of paths) {
  const match = path.match(/^(.*)-(\d+)x(\d+)(\.[^.\/]+)$/)
  if (!match || Number(match[2]) < 300) continue
  const original = `${match[1]}${match[4]}`
  if (!available.has(original)) continue
  const group = groups.get(original) || []
  group.push(path)
  groups.set(original, group)
}
const manifest = {}
for (const [original, variants] of groups) {
  const source = await sharp(resolve(root, `public${decodeURIComponent(original)}`)).metadata()
  if (!source.width || !source.height) continue
  const candidates = []
  for (const path of variants) {
    const image = await sharp(resolve(root, `public${decodeURIComponent(path)}`)).metadata()
    if (!image.width || !image.height || image.width >= source.width) continue
    // Exclude square/cropped thumbnails and accept rounding in proportional sizes.
    if (Math.abs(image.width / image.height - source.width / source.height) / (source.width / source.height) > 0.01) continue
    candidates.push({ src: path, width: image.width })
  }
  if (!candidates.length) continue
  candidates.push({ src: original, width: source.width })
  candidates.sort((a, b) => a.width - b.width)
  manifest[original] = candidates.filter((item, index, array) => index === 0 || item.width !== array[index - 1].width)
}
await writeFile(resolve(root, 'src/content/wordpress-responsive-images.json'), `${JSON.stringify(manifest, null, 2)}\n`)
console.log(`Indexed existing proportional sizes for ${Object.keys(manifest).length} WordPress images.`)
