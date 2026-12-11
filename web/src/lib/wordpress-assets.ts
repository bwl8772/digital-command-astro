import assetPaths from '../content/wordpress-asset-paths.json'

// Only rewrite paths whose mirror was successfully recorded. Missing files keep
// their original URL so the migration never silently points to a nonexistent copy.
const paths = new Set(assetPaths)

export function localizeWordPressAssets(value: string) {
  return value.replace(
    /(?:https?:)?\/\/(?:www\.)?(?:digitalcommand\.co|wordpress-1565623-6085193\.cloudwaysapps\.com)(\/wp-(?:content|includes)\/[^\s"'<>\\)]+)/gi,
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
