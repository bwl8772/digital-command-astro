function plainText(value: string) {
  return value
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([\da-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&(?:nbsp|#160);/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&(?:quot|#34);/gi, '"')
    .replace(/&(?:apos|#39|#039);/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&hellip;/gi, '…')
    .replace(/\s+/g, ' ')
    .trim()
}

export const DEFAULT_SOCIAL_IMAGE = '/images/digital-command-social.png'

const INDEXABLE_ROBOTS = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'

export function robotsDirective(noIndex?: boolean | null) {
  return noIndex ? 'noindex, nofollow' : INDEXABLE_ROBOTS
}

export function absoluteSocialImage(image: string | null | undefined, site?: URL | string | null) {
  return new URL(image?.trim() || DEFAULT_SOCIAL_IMAGE, site || 'https://digitalcommand.co').href
}

export function snapshotSocialImage(html: string) {
  const urls = [...html.matchAll(/(?:src|data-src)=["']([^"']+\.(?:png|jpe?g|webp)(?:\?[^"']*)?)["']/gi)].map((match) => match[1])
  return urls.find((url) => /(?:1024|1200|1536|1600|1920|2048)/.test(url) && !/logo|icon|sprite|thumb/i.test(url)) || DEFAULT_SOCIAL_IMAGE
}

/** Prefer editorial metadata, then use a meaningful paragraph from the page. */
export function contentDescription(title: string, excerpt?: string | null, html?: string | null, body?: unknown) {
  const blocks = Array.isArray(body) ? body : []
  const portableParagraphs = blocks.flatMap((block) => {
    if (!block || typeof block !== 'object' || block._type !== 'block' || !Array.isArray(block.children)) return []
    return [block.children.map((child: { text?: unknown }) => typeof child?.text === 'string' ? child.text : '').join('')]
  })
  const htmlParagraphs = [...(html || '').matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map((match) => match[1])
  const choices = [excerpt || '', ...portableParagraphs, ...htmlParagraphs].map(plainText)
  const text = choices.find((value) => value.length >= 40) || choices.find(Boolean) || `${title} | Digital Command`
  if (text.length <= 160) return text
  const shortened = text.slice(0, 157).replace(/\s+\S*$/, '')
  return `${shortened || text.slice(0, 157)}…`
}
