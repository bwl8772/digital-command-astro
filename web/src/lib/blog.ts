import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { getExportedPosts } from './exported-content'
import { getAuthors, getCategories, getPosts, getTags, type BlogCategory } from './sanity'
import { localizeWordPressAssets } from './wordpress-assets'
import { belongsToArchive, mergeAuthorArchives, mergeTagArchives } from './archive-membership'
import wordpressArchives from '../content/wordpress-archives.json'
import { selectArchiveImage } from './archive-image'
import { contextualizeHistoricalForecast } from './historical-forecast'

export const POSTS_PER_PAGE = 10

export interface BlogPostSummary {
  title: string
  path: string
  excerpt?: string | null
  publishedAt?: string | null
  imageUrl?: string | null
  wordpressId?: number | null
  authorRef?: string | null
  tagRefs?: string[] | null
  useSanityTags?: boolean | null
}

export interface TaxonomyArchive { title: string; path: string; wordpressIds: number[]; authorRef?: string; tagRef?: string }

/** The saved WordPress taxonomy preserves legacy tag and author URLs while
 * the articles themselves continue to come from Sanity. */
export function getWordPressArchives() {
  return wordpressArchives
}

export async function getBlogData(): Promise<{ posts: BlogPostSummary[], categories: BlogCategory[] }> {
  if (import.meta.env.CONTENT_SOURCE === 'export') {
    const docs = readFileSync(resolve(process.cwd(), '../migration/sanity/import.ndjson'), 'utf8')
      .split('\n').filter(Boolean).map((line) => JSON.parse(line))
    const posts = getExportedPosts().map(post => ({ ...post, excerpt: contextualizeHistoricalForecast(post.excerpt) }))
    const categories = docs.filter((doc) => doc._type === 'category').map((category) => ({
      title: category.title as string,
      path: category.path as string,
      postPaths: docs.filter((doc) => doc._type === 'post' && doc.categories?.some((ref: { _ref: string }) => ref._ref === category._id))
        .map((doc) => doc.path as string),
    }))
    return { posts, categories: withEmptyCategory(categories) }
  }

  const [posts, categories] = await Promise.all([getPosts(), getCategories()])
  return {
    posts: posts.map((post) => ({ ...post, excerpt: post.excerpt ? contextualizeHistoricalForecast(post.excerpt) : post.excerpt, imageUrl: selectArchiveImage(post, localizeWordPressAssets) })),
    categories: withEmptyCategory(categories),
  }
}

function withEmptyCategory(categories: BlogCategory[]) {
  const seen = new Set<string>()
  for (const category of categories) {
    if (!/^\/category\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(category.path)) throw new Error(`Invalid category archive path: ${category.path}`)
    if (seen.has(category.path)) throw new Error(`Duplicate category archive path: ${category.path}`)
    seen.add(category.path)
  }
  // WordPress exposes this archive even when no posts use its default category.
  return categories.some((category) => category.path === '/category/uncategorized')
    ? categories
    : [...categories, { title: 'Uncategorized', path: '/category/uncategorized', postPaths: [] }]
}

export async function getTaxonomyPaths(type: 'tags' | 'authors') {
  const { posts, categories } = await getBlogData()
  const legacyArchives = getWordPressArchives()[type]
  const archives = import.meta.env.CONTENT_SOURCE === 'export' ? legacyArchives
    : type === 'authors' ? mergeAuthorArchives(legacyArchives, await getAuthors())
    : mergeTagArchives(legacyArchives, await getTags())
  return archives.flatMap((archive) => {
    const archivePosts = posts.filter((post) => belongsToArchive(type, post, archive))
    const totalPages = Math.max(1, Math.ceil(archivePosts.length / POSTS_PER_PAGE))
    const slug = archive.path.split('/').pop() || ''
    return Array.from({ length: totalPages }, (_, index) => {
      const page = index + 1
      return {
        params: { archive: page === 1 ? slug : `${slug}/page/${page}` },
        props: { archive, categories, posts: archivePosts.slice(index * POSTS_PER_PAGE, page * POSTS_PER_PAGE), page, totalPages },
      }
    })
  })
}
