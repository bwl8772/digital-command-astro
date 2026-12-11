import type { APIRoute } from 'astro'
import { getBlogData, getTaxonomyPaths, POSTS_PER_PAGE } from '../lib/blog'
import { getExportedDocuments } from '../lib/exported-content'
import { CORE_PAGE_PATHS, normalizeSitePath } from '../lib/paths'
import { getSitemapContentPaths } from '../lib/sanity'
import { getCorePages } from '../lib/core-pages'
import { loadLandingPagePreviews } from '../lib/landing-page-previews'
import { readFileSync } from 'node:fs'

export const GET: APIRoute = async ({ site }) => {
  if (!site) throw new Error('Set the Astro site URL before generating the sitemap.')
  const systemPaths = new Set(['/404', '/500', '/3xx', '/digital-training', '/vector'])
  const paths = new Set<string>(CORE_PAGE_PATHS.filter((path) => !systemPaths.has(path)))
  for (const page of await getCorePages()) {
    if (page.seo?.noIndex || page.seo?.canonicalUrl) paths.delete(page.path)
  }
  const documents = import.meta.env.CONTENT_SOURCE === 'export'
    ? getExportedDocuments()
    : await getSitemapContentPaths()
  for (const document of documents) {
    if (document.path === '/landing-page' && 'legacyHtml' in document && !document.legacyHtml.trim()) continue
    paths.add(normalizeSitePath(document.path))
  }
  if (import.meta.env.CONTENT_SOURCE === 'export') {
    for (const preview of loadLandingPagePreviews(import.meta.env.LANDING_PAGE_PREVIEW_FILE, import.meta.env.LANDING_PAGE_PREVIEW_DIR)) paths.delete(preview.path)
    if (import.meta.env.CONVERSION_PREVIEW_FILE) {
      const preview = JSON.parse(readFileSync(import.meta.env.CONVERSION_PREVIEW_FILE, 'utf8')) as { posts?: Array<{ path?: string }> }
      for (const post of preview.posts || []) if (post.path) paths.delete(normalizeSitePath(post.path))
    }
  }

  const { posts, categories } = await getBlogData()
  for (let page = 2; page <= Math.ceil(posts.length / POSTS_PER_PAGE); page++) paths.add(`/blog/page/${page}`)
  for (const category of categories) {
    paths.add(normalizeSitePath(category.path))
    for (let page = 2; page <= Math.ceil(category.postPaths.length / POSTS_PER_PAGE); page++) {
      paths.add(`${normalizeSitePath(category.path)}/page/${page}`)
    }
  }
  for (const type of ['tags', 'authors'] as const) {
    for (const route of await getTaxonomyPaths(type)) {
      paths.add(`/${type === 'tags' ? 'tag' : 'author'}/${route.params.archive}`)
    }
  }

  const escapeXml = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;')
  const entries = [...paths].sort().map((path) => `  <url><loc>${escapeXml(new URL(path, site).href)}</loc></url>`).join('\n')
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  })
}
