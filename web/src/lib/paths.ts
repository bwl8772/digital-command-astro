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

export function paramFromSitePath(path: string) {
  return normalizeSitePath(path).replace(/^\//, '')
}
