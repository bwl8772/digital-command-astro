import { getSanityClient } from './sanity-client'
import {
  POSTS_QUERY,
  ROUTABLE_CONTENT_BY_PATH_QUERY,
  ROUTABLE_CONTENT_PATHS_QUERY,
} from './queries'
import { CORE_PAGE_PATHS, normalizeSitePath } from './paths'

export { CORE_PAGE_PATHS, isCorePagePath, normalizeSitePath, paramFromSitePath } from './paths'

export function getRoutableContentByPath(path: string) {
  return getSanityClient().fetch(ROUTABLE_CONTENT_BY_PATH_QUERY, {
    path: normalizeSitePath(path),
    corePaths: [...CORE_PAGE_PATHS],
  })
}

interface SanityPostSummary {
  _id: string
  wordpressId?: number | null
  title: string
  path: string
  excerpt?: string | null
  publishedAt?: string | null
  authorRef?: string | null
  tagRefs?: string[] | null
  useSanityTags?: boolean | null
  heroImage?: { sourceUrl?: string | null; asset?: { url?: string | null } | null } | null
  legacyFeaturedImageUrl?: string | null
  hasStructuredBody?: boolean | null
  firstBodyImage?: { sourceUrl?: string | null; asset?: { url?: string | null } | null } | null
  fallbackHtml?: string | null
}

export function getPosts() {
  return getSanityClient().fetch<SanityPostSummary[]>(POSTS_QUERY)
}

export function getAuthors() {
  return getSanityClient().fetch<Array<{ _id: string; name: string; slug: string }>>(
    `*[_type == "author" && defined(slug.current)]{_id, name, "slug": slug.current}`,
  )
}

export function getTags() {
  return getSanityClient().fetch<Array<{ _id: string; title: string; slug: string }>>(
    `*[_type == "tag" && defined(slug.current)]{_id, title, "slug": slug.current}`,
  )
}

export interface BlogCategory {
  title: string
  path: string
  postPaths: string[]
}

export function getCategories() {
  return getSanityClient().fetch<BlogCategory[]>(`*[_type == "category" && defined(path)] | order(title asc) {
    title, path, "postPaths": *[_type == "post" && references(^._id) && defined(path)].path
  }`)
}

export function getRoutableContentPaths() {
  return getSanityClient().fetch(ROUTABLE_CONTENT_PATHS_QUERY, { corePaths: [...CORE_PAGE_PATHS] })
}

export async function getSitemapContentPaths() {
  const pages = await getSanityClient().fetch<Array<{ path: string; placeholderHtml?: string | null; placeholderBodyCount?: number | null; placeholderSectionCount?: number | null }>>(`
    *[_type in ["marketingPage", "post"] && defined(path) && !(path in $corePaths) && seo.noIndex != true && !defined(seo.canonicalUrl)]{
      path,
      "placeholderHtml": select(path == "/landing-page" => legacyHtml),
      "placeholderBodyCount": select(path == "/landing-page" => count(body)),
      "placeholderSectionCount": select(path == "/landing-page" => count(sections))
    }
  `, { corePaths: [...CORE_PAGE_PATHS] })
  return pages.filter(page => page.path !== '/landing-page' || Boolean(page.placeholderHtml?.trim() || page.placeholderBodyCount || page.placeholderSectionCount))
}

export function getHumanSitemapContent() {
  return getSanityClient().fetch<Array<{ _type: 'post' | 'marketingPage'; title: string; path: string }>>(`
    *[_type in ["marketingPage", "post"] && defined(path) && defined(title) && !(path in $corePaths) && seo.noIndex != true && !defined(seo.canonicalUrl) && (length(legacyHtml) > 0 || length(body) > 0 || length(sections) > 0)] | order(title asc){_type, title, path}
  `, { corePaths: [...CORE_PAGE_PATHS] })
}
