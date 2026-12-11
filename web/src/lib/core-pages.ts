import { readFileSync } from 'node:fs'
import { getSanityClient } from './sanity-client'
import { SNAPSHOT_PAGE_PATHS } from './paths'
import { previewFiles } from './preview-files'
import type { MarketingPage } from '../sanity.types'

export type CorePage = Omit<MarketingPage, 'seo'> & {
  seo?: {
    title?: string | null
    description?: string | null
    canonicalUrl?: string | null
    noIndex?: boolean | null
    socialImage?: { alt?: string | null; asset?: { url?: string | null } | null } | null
  } | null
}

let cached: Promise<CorePage[]> | undefined

/** Read explicitly enabled, published replacements; local previews are always noindex. */
export function getCorePages(): Promise<CorePage[]> {
  return cached ??= loadCorePages()
}

async function loadCorePages(): Promise<CorePage[]> {
  if (import.meta.env.CONTENT_SOURCE === 'export') {
    const previewFile = import.meta.env.CORE_PAGE_PREVIEW_FILE || import.meta.env.CORE_FAQ_PREVIEW_FILE
    const files = previewFiles(previewFile, import.meta.env.CORE_PAGE_PREVIEW_DIR)
    const seen = new Set<string>()
    return files.map(file => {
      const draft = JSON.parse(readFileSync(file, 'utf8')) as MarketingPage
      if (draft._type !== 'marketingPage' || !draft._id?.startsWith('drafts.') || !SNAPSHOT_PAGE_PATHS.includes(draft.path as (typeof SNAPSHOT_PAGE_PATHS)[number]) || !draft.title || !Array.isArray(draft.sections) || !draft.sections.length) {
        throw new Error(`Core preview ${file} must be a draft marketing page for a snapshot-backed path with a title and sections.`)
      }
      if (seen.has(draft.path)) throw new Error(`Duplicate core preview route: ${draft.path}`)
      seen.add(draft.path)
      return { ...draft, seo: { title: draft.seo?.title, description: draft.seo?.description, noIndex: true } }
    })
  }
  const pages = await getSanityClient().fetch<CorePage[]>(`*[_type == "marketingPage" && path in $paths && renderAsCorePage == true && !(_id in path("drafts.**"))]{ _id, _type, title, path, sections, seo { title, description, canonicalUrl, noIndex, socialImage { alt, asset->{ _id, url } } } }`, { paths: [...SNAPSHOT_PAGE_PATHS] })
  const seen = new Set<string>()
  for (const page of pages) {
    if (seen.has(page.path)) throw new Error(`More than one published Sanity page is enabled for ${page.path}.`)
    if (!page.title || !page.sections?.length) throw new Error(`The published Sanity page enabled for ${page.path} has no title or sections.`)
    seen.add(page.path)
  }
  return pages
}
