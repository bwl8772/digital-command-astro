import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { getExportedPosts } from './exported-content'
import { getAuthors, getCategories, getPosts, getTags, type BlogCategory } from './sanity'
import { localizeWordPressAssets } from './wordpress-assets'
import { belongsToArchive, mergeAuthorArchives, mergeTagArchives } from './archive-membership'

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
  const tags = new Map<number, TaxonomyArchive>()
  const authors = new Map<number, TaxonomyArchive>()
  const directory = resolve(process.cwd(), '../migration/wordpress-export/posts')
  const files = existsSync(directory) ? readdirSync(directory).filter((name) => name.endsWith('.json')) : []
  for (const file of files) {
    const record = JSON.parse(readFileSync(resolve(directory, file), 'utf8'))
    const postId = record.post?.id
    if (typeof postId !== 'number') continue
    for (const tag of record.terms?.post_tag || []) {
      const entry: TaxonomyArchive = tags.get(tag.id) || { title: tag.name, path: `/tag/${tag.slug}`, wordpressIds: [] }
      entry.wordpressIds.push(postId)
      tags.set(tag.id, entry)
    }
    if (record.author?.slug) {
      const author = record.author
      const entry: TaxonomyArchive = authors.get(author.id) || { title: author.name, path: `/author/${author.slug}`, wordpressIds: [], authorRef: `wordpress.author.${author.id}` }
      entry.wordpressIds.push(postId)
      authors.set(author.id, entry)
    }
  }
  if (!tags.has(42)) tags.set(42, { title: 'More Tangle', path: '/tag/more-tangle', wordpressIds: [] })
  if (!authors.has(10)) authors.set(10, { title: 'darshan development', path: '/author/darshandevelopment', wordpressIds: [], authorRef: 'wordpress.author.10' })
  if (!authors.has(8)) authors.set(8, { title: 'Digital Command Tech Help', path: '/author/tech_support', wordpressIds: [], authorRef: 'wordpress.author.8' })
  return { tags: [...tags.values()], authors: [...authors.values()] }
}

export async function getBlogData(): Promise<{ posts: BlogPostSummary[], categories: BlogCategory[] }> {
  if (import.meta.env.CONTENT_SOURCE === 'export') {
    const docs = readFileSync(resolve(process.cwd(), '../migration/sanity/import.ndjson'), 'utf8')
      .split('\n').filter(Boolean).map((line) => JSON.parse(line))
    const posts = getExportedPosts()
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
    posts: posts.map((post) => ({ ...post, imageUrl: post.heroImage?.asset?.url || (post.heroImage?.sourceUrl || post.legacyFeaturedImageUrl ? localizeWordPressAssets(post.heroImage?.sourceUrl || post.legacyFeaturedImageUrl || '') : null) })),
    categories: withEmptyCategory(categories),
  }
}

function withEmptyCategory(categories: BlogCategory[]) {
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
