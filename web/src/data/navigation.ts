export interface NavItem {
  label: string
  href: string
  children?: NavItem[]
}

/** The only site menu. Every page renders this through SiteHeader. */
export const primaryNav: NavItem[] = [
  {
    label: 'Solutions',
    href: '/solutions',
    children: [
      { label: 'AI Launchpad', href: '/launchpad' },
      { label: 'Consulting', href: '/consulting' },
      { label: 'Navi AI Orchestrator', href: '/get-navi' },
      { label: 'Resiliency Services', href: '/change-management' },
      { label: 'Expert Network', href: '/expert-network' },
      { label: 'AI Training', href: '/training' },
    ],
  },
  {
    label: 'Resources',
    href: '/resources',
    children: [
      { label: 'Events', href: '/events' },
      { label: 'Webinars', href: '/webinars' },
      { label: 'Blogs', href: '/blog' },
      {
        label: 'Academy',
        href: '/digital-academy',
        children: [
          { label: 'Courses', href: 'https://learn.digitalcommand.co/courses' },
          { label: 'Digital Fellowship', href: '/fellowship' },
        ],
      },
    ],
  },
  {
    label: 'About',
    href: '/about-us',
    children: [
      { label: 'Our Story', href: '/our-story' },
      { label: 'Dr. Brian Lambert', href: 'https://www.drbrianlambert.com' },
      { label: 'FAQs', href: '/faq' },
      { label: 'Contact', href: '/contact' },
    ],
  },
  { label: '230k by 2030', href: '/230k-by-2030' },
]

/** Heroes on these pages are not full-bleed, so the header stays solid. */
const solidHeaderPaths = new Set(['/launchpad', '/faq'])

export function usesOverlayHeader(path: string): boolean {
  return !solidHeaderPaths.has(path)
}

export function navMenuId(href: string): string {
  return `submenu-${href.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase()}`
}
