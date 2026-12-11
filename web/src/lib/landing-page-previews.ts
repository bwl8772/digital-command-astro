import { readFileSync } from 'node:fs'
import type { MarketingPage } from '../sanity.types'
import { isCorePagePath, isReservedGeneratedPath, normalizeSitePath } from './paths'
import { previewFiles } from './preview-files'

/** Local export-mode replacements only. Never used for a Sanity-backed build. */
export function loadLandingPagePreviews(file?: string, directory?: string): MarketingPage[] {
  const seen = new Set<string>()
  return previewFiles(file, directory).map(path => {
    const draft = JSON.parse(readFileSync(path, 'utf8')) as MarketingPage
    if (draft._type !== 'marketingPage' || !draft._id?.startsWith('drafts.') || !draft.path || draft.path !== normalizeSitePath(draft.path) || isCorePagePath(draft.path) || isReservedGeneratedPath(draft.path) || !draft.title || !Array.isArray(draft.sections) || !draft.sections.length) {
      throw new Error(`Landing-page preview ${path} must be a draft with a non-core canonical path, title, and sections.`)
    }
    if (seen.has(draft.path)) throw new Error(`Duplicate landing-page preview route: ${draft.path}`)
    seen.add(draft.path)
    return draft
  })
}
