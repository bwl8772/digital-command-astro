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

export function getPosts() {
  return sanityClient.fetch(POSTS_QUERY)
}

export function getRoutableContentPaths() {
  return sanityClient.fetch(ROUTABLE_CONTENT_PATHS_QUERY, { corePaths: [...CORE_PAGE_PATHS] })
}
