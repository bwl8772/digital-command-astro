import { sanityClient } from 'sanity:client'
import {
  POSTS_QUERY,
  ROUTABLE_CONTENT_BY_PATH_QUERY,
  ROUTABLE_CONTENT_PATHS_QUERY,
} from './queries'
import { CORE_PAGE_PATHS, normalizeSitePath } from './paths'

export { CORE_PAGE_PATHS, isCorePagePath, normalizeSitePath, paramFromSitePath } from './paths'

export function getRoutableContentByPath(path: string) {
  return sanityClient.fetch(ROUTABLE_CONTENT_BY_PATH_QUERY, {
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
  heroImage?: { asset?: { url?: string | null } | null } | null
  legacyFeaturedImageUrl?: string | null
}

export function getPosts() {
  return sanityClient.fetch<SanityPostSummary[]>(POSTS_QUERY)
}

export interface BlogCategory {
  title: string
  path: string
  postPaths: string[]
}

export function getCategories() {
  return sanityClient.fetch<BlogCategory[]>(`*[_type == "category" && defined(path)] | order(title asc) {
    title, path, "postPaths": *[_type == "post" && references(^._id) && defined(path)].path
  }`)
}

export function getRoutableContentPaths() {
  return sanityClient.fetch(ROUTABLE_CONTENT_PATHS_QUERY, { corePaths: [...CORE_PAGE_PATHS] })
}

export function getSitemapContentPaths() {
  return sanityClient.fetch<Array<{ path: string }>>(`
    *[_type in ["marketingPage", "post"] && defined(path) && !(path in $corePaths) && seo.noIndex != true && !defined(seo.canonicalUrl)]{path}
  `, { corePaths: [...CORE_PAGE_PATHS] })
}
