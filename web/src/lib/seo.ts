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
    .replace(/\s+/g, ' ')
    .trim()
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
