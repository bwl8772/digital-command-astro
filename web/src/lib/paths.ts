export const SNAPSHOT_PAGE_PATHS = [
  '/', '/solutions', '/launchpad', '/consulting', '/get-navi', '/change-management',
  '/expert-network', '/resources', '/events', '/webinars', '/digital-academy',
  '/fellowship', '/about-us', '/our-story', '/faq', '/contact', '/230k-by-2030',
] as const

export const CORE_PAGE_PATHS = [
  '/',
  '/solutions',
  '/launchpad',
  '/consulting',
  '/get-navi',
  '/change-management',
  '/expert-network',
  '/digital-training',
  '/training',
  '/training/claude',
  '/training/gemini',
  '/training/microsoft-copilot',
  '/training/ai-coding-for-business',
  '/resources',
  '/events',
  '/webinars',
  '/blog',
  '/digital-academy',
  '/fellowship',
  '/about-us',
  '/our-story',
  '/faq',
  '/contact',
  '/230k-by-2030',
  '/404',
  '/vector',
  '/500',
  '/3xx',
] as const

export function normalizeSitePath(path = '') {
  const trimmed = path.replace(/^\/+|\/+$/g, '')
  return trimmed ? `/${trimmed}` : '/'
}

export function isCorePagePath(path: string) {
  return CORE_PAGE_PATHS.includes(normalizeSitePath(path) as (typeof CORE_PAGE_PATHS)[number])
}

/** These routes are generated elsewhere, rather than by the Sanity catch-all. */
export function isReservedGeneratedPath(path: string) {
  const normalized = normalizeSitePath(path)
  return normalized === '/sitemap.xml' || normalized === '/webinars/ai-for-everyone' ||
    /^\/(?:author|tag|category)\//.test(normalized) || /^\/blog\/page\/\d+$/.test(normalized)
}

export function paramFromSitePath(path: string) {
  return normalizeSitePath(path).replace(/^\//, '')
}
