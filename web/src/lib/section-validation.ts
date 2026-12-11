import { contentLink } from './content-link'

type Section = { _type?: string; _key?: string; heading?: string | null; image?: unknown; imageIsLink?: boolean | null; link?: { label?: string | null; href?: string | null } | null; layout?: string | null; images?: unknown[] | null }

/** Fail a build rather than silently omitting unknown or malformed content. */
export function validatePageSections(sections: Section[]) {
  const supportedTypes = new Set(['heroSection', 'contentSection', 'featureSection', 'faqSection', 'latestPostsSection', 'imageGallerySection', 'copyTemplateSection'])
  const keys = new Set<string>()
  for (const [index, section] of sections.entries()) {
    if (!section || !section._type || !supportedTypes.has(section._type)) throw new Error(`Unsupported page section at position ${index + 1}.`)
    if (!section._key || keys.has(section._key)) throw new Error(`Page section ${index + 1} needs a unique key.`)
    if (typeof section.heading !== 'string' || !section.heading.trim()) throw new Error(`Page section ${index + 1} needs a heading.`)
    if (section._type === 'heroSection' && index !== 0) throw new Error('A page hero must be the first section, and only one is allowed.')
    if (section._type === 'contentSection' && section.imageIsLink && (!section.image || !section.link?.label?.trim() || !contentLink(section.link.href))) throw new Error(`Linked image in page section ${index + 1} needs an image and a valid section link.`)
    if (section._type === 'imageGallerySection' && ((!Array.isArray(section.images) || !section.images.length) || (section.layout && !['grid', 'carousel'].includes(section.layout)))) throw new Error(`Image gallery in page section ${index + 1} needs images and a supported layout.`)
    keys.add(section._key)
  }
}
