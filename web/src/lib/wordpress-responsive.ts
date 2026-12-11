import responsiveImages from '../content/wordpress-responsive-images.json'
import archiveImages from '../content/archive-responsive-images.json'

type ArchiveImage = { width: number; height: number; variants: Array<{ src: string; width: number }> }
export function archiveResponsiveImage(source: string): ArchiveImage | undefined {
  if (!source.startsWith('/') || source.startsWith('//')) return undefined
  try {
    const path = encodeURI(decodeURI(source.split(/[?#]/, 1)[0]))
    return (archiveImages as Record<string, ArchiveImage>)[path]
  } catch { return undefined }
}

/** Existing proportional WordPress sizes, when the local mirror contains them. */
export function wordpressResponsiveSrcset(source: string): string | undefined {
  if (!source.startsWith('/') || source.startsWith('//')) return undefined
  let path: string
  try { path = encodeURI(decodeURI(source.split(/[?#]/, 1)[0])) } catch { return undefined }
  const candidates = (responsiveImages as Record<string, Array<{ src: string; width: number }>>)[path]
  return candidates?.map(image => `${image.src} ${image.width}w`).join(', ')
}
