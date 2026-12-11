/** Resolve old WordPress origins without changing links to the separate Academy. */
export function contentLink(value: string | null | undefined): string | null {
  const href = value?.trim() || ''
  if (!href || href === '#') return null
  if (href.startsWith('/') && !href.startsWith('//')) return href
  if (href.startsWith('#')) return href
  if (/^(mailto:|tel:)/i.test(href)) return href
  try {
    const url = new URL(href.startsWith('//') ? `https:${href}` : href)
    if (!['http:', 'https:'].includes(url.protocol)) return null
    const hostname = url.hostname.toLowerCase().replace(/^www\./, '')
    if (hostname === 'digitalcommand.co' || hostname === 'wordpress-1565623-6085193.cloudwaysapps.com') return `${url.pathname}${url.search}${url.hash}`
    if (hostname === 'learn.wordpress-1565623-6085193.cloudwaysapps.com') return `https://learn.digitalcommand.co${url.pathname}${url.search}${url.hash}`
    return url.href
  } catch {
    return null
  }
}
