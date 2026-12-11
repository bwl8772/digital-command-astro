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
    // These imported destinations have working HTTPS endpoints. Keep the
    // original path, query, and fragment while avoiding insecure navigation.
    if (url.protocol === 'http:' && ['pinterest.com', 'drbrianlambert.com', 'openai.com', 'developers.google.com', 'elastic.co'].includes(hostname)) url.protocol = 'https:'
    if (hostname === 'whitehouse.gov' && url.pathname === '/wp-content/uploads/2024/03/ERP-2024-CHAPTER-7.pdf') return `https://bidenwhitehouse.archives.gov${url.pathname}${url.search}${url.hash}`
    if (hostname === 'drbrianlambert.com' && url.pathname.replace(/\/$/, '') === '/business-elasticity-through-data-driven-strategies-and-ai') return 'https://www.linkedin.com/pulse/business-elasticity-through-data-driven-strategies-ai-brian-lambert-oos9e'
    if (hostname === 'drbrianlambert.com' && url.pathname.replace(/\/$/, '') === '/ai-age-shifting-minds-work-and-strategy') return null
    if (hostname === 'digitalcommand.co' || hostname === 'wordpress-1565623-6085193.cloudwaysapps.com') return `${url.pathname}${url.search}${url.hash}`
    if (hostname === 'learn.wordpress-1565623-6085193.cloudwaysapps.com') return `https://learn.digitalcommand.co${url.pathname}${url.search}${url.hash}`
    if (url.pathname === '/' && !url.search && !url.hash) {
      if (hostname === 'digital.learnworlds.com') return 'https://learn.digitalcommand.co/'
      if (hostname === 'theaileadbook.com') return 'https://drbrianlambert.com/ai-lead/'
      if (hostname === 'aileadpodcast.com' || hostname === 'digitalflight.pro') return 'https://drbrianlambert.com/podcasts/'
    }
    return url.href
  } catch {
    return null
  }
}
