import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

interface AssetRecord { path: string; error?: string }

// Only rewrite paths whose mirror was successfully recorded. Missing files keep
// their original URL so the migration never silently points to a nonexistent copy.
const manifestPath = resolve(process.cwd(), '../migration/inventory/wordpress-assets.json')
let paths = new Set<string>()
try {
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as AssetRecord[]
  paths = new Set(manifest.filter((item) => !item.error).map((item) => item.path))
} catch {
  // A checkout without the optional mirror still renders the source URLs.
}

export function localizeWordPressAssets(value: string) {
  return value.replace(
    /https?:\/\/(?:www\.)?digitalcommand\.co(\/wp-(?:content|includes)\/[^\s"'<>\\)]+)/gi,
    (original, relative: string) => {
      try {
        const url = new URL(relative.replaceAll('&amp;', '&'), 'https://digitalcommand.co')
        return paths.has(url.pathname) ? relative : original
      } catch {
        return original
      }
    },
  )
}
