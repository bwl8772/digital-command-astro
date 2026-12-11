import { defineQuery } from 'groq'

const seoFields = /* groq */ `
  seo {
    title,
    description,
    canonicalUrl,
    noIndex,
    socialImage {
      alt,
      asset->{ _id, url }
    }
  }
`

const figureFields = /* groq */ `
  alt,
  caption,
  sourceUrl,
  asset->{ _id, url, metadata { lqip, dimensions } }
`

export const ROUTABLE_CONTENT_BY_PATH_QUERY = defineQuery(/* groq */ `
  *[(_type == "marketingPage" || _type == "post") && path == $path && !(path in $corePaths)][0]{
    _id,
    _type,
    title,
    path,
    excerpt,
    publishedAt,
    "authorName": author->name,
    heroImage { ${figureFields} },
    ${seoFields},
    legacyHtml,
    legacyFeaturedImageUrl,
    body,
    sections
  }
`)

export const POSTS_QUERY = defineQuery(/* groq */ `
  *[_type == "post" && defined(path)] | order(publishedAt desc) {
    _id,
    wordpressId,
    title,
    path,
    excerpt,
    publishedAt,
    "authorName": author->name,
    "authorRef": author._ref,
    "tagRefs": tags[]._ref,
    useSanityTags,
    heroImage { ${figureFields} },
    legacyFeaturedImageUrl,
    "hasStructuredBody": coalesce(count(body), 0) > 0,
    "firstBodyImage": body[_type in ["figure", "importedFigure"]][0] { ${figureFields} },
    "fallbackHtml": select(!defined(heroImage.asset) && coalesce(heroImage.sourceUrl, "") == "" && coalesce(legacyFeaturedImageUrl, "") == "" && coalesce(count(body), 0) == 0 => legacyHtml)
  }
`)

export const ROUTABLE_CONTENT_PATHS_QUERY = defineQuery(/* groq */ `
  *[(_type == "marketingPage" || _type == "post") && defined(path) && !(path in $corePaths)]{
    _id,
    _type,
    path
  }
`)
