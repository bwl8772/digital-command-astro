interface Archive {
  wordpressIds: number[]
  authorRef?: string
  tagRef?: string
}

interface Post {
  wordpressId?: number | null
  authorRef?: string | null
  tagRefs?: string[] | null
  useSanityTags?: boolean | null
}

export function belongsToArchive(type: 'tags' | 'authors', post: Post, archive: Archive) {
  // The export preview has no Sanity reference; an explicit null from Sanity
  // means the editor removed the author and must not revive the old association.
  if (type === 'authors' && 'authorRef' in post) return Boolean(post.authorRef && post.authorRef === archive.authorRef)
  if (type === 'tags' && (post.useSanityTags || (post.wordpressId == null && 'tagRefs' in post))) {
    return Boolean(archive.tagRef && post.tagRefs?.includes(archive.tagRef))
  }
  return post.wordpressId != null && archive.wordpressIds.includes(post.wordpressId)
}

export function mergeTagArchives<T extends Archive & { path: string; title: string }>(
  existing: T[], tags: Array<{ _id: string; title: string; slug: string }>,
): Array<T | (Archive & { path: string; title: string })> {
  const result: Array<T | (Archive & { path: string; title: string })> = existing.map(archive => ({ ...archive }))
  for (const tag of tags) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(tag.slug)) throw new Error(`Invalid tag archive slug for ${tag._id}`)
    const path = `/tag/${tag.slug}`
    const archive = result.find(item => item.path === path)
    if (archive?.tagRef) throw new Error(`Duplicate tag archive path: ${path}`)
    if (archive) archive.tagRef = tag._id
    else result.push({ title: tag.title, path, tagRef: tag._id, wordpressIds: [] })
  }
  return result
}

export function mergeAuthorArchives<T extends Archive & { path: string; title: string }>(
  existing: T[], authors: Array<{ _id: string; name: string; slug: string }>,
): Array<T | (Archive & { path: string; title: string })> {
  const result: Array<T | (Archive & { path: string; title: string })> = [...existing]
  for (const author of authors) {
    if (result.some(archive => archive.authorRef === author._id)) continue
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(author.slug)) throw new Error(`Invalid author archive slug for ${author._id}`)
    const path = `/author/${author.slug}`
    if (result.some(archive => archive.path === path)) throw new Error(`Duplicate author archive path: ${path}`)
    result.push({ title: author.name, path, authorRef: author._id, wordpressIds: [] })
  }
  return result
}
