import { parseFragment, type DefaultTreeAdapterTypes } from 'parse5'

type Image = { sourceUrl?: string | null; asset?: { url?: string | null } | null }
type ArchiveImagePost = {
  heroImage?: Image | null
  legacyFeaturedImageUrl?: string | null
  hasStructuredBody?: boolean | null
  firstBodyImage?: Image | null
  fallbackHtml?: string | null
}

function firstLegacyImage(html?: string | null): string | null {
  if (!html) return null
  const find = (node: DefaultTreeAdapterTypes.Node): string | null => {
    if ('tagName' in node && node.tagName === 'img') {
      const attrs = Object.fromEntries(node.attrs.map(({ name, value }) => [name, value])) as Record<string, string>
      const src = [attrs.src, attrs['data-src']].find(value => value && (/^\/(?!\/)/.test(value) || /^https?:\/\//i.test(value)))
      if (src) return src
    }
    if ('childNodes' in node) for (const child of node.childNodes) { const result = find(child); if (result) return result }
    return null
  }
  return find(parseFragment(html))
}

/** Respect the editorial image and structured body before using imported HTML. */
export function selectArchiveImage(post: ArchiveImagePost, localize: (url: string) => string): string | null {
  const featured = post.heroImage?.asset?.url || post.heroImage?.sourceUrl || post.legacyFeaturedImageUrl
  const bodyImage = post.firstBodyImage?.asset?.url || post.firstBodyImage?.sourceUrl
  const source = featured || bodyImage || (post.hasStructuredBody ? null : firstLegacyImage(post.fallbackHtml))
  return source ? localize(source) : null
}
