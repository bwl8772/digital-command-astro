import { defineArrayMember, defineField, defineType } from 'sanity'
import { ImportedPostInput } from './ImportedPostInput'
import { PreparedSectionsInput } from './PreparedSectionsInput'

const CORE_PAGE_PATHS = [
  '/',
  '/solutions',
  '/launchpad',
  '/consulting',
  '/get-navi',
  '/change-management',
  '/expert-network',
  '/digital-training',
  '/training',
  '/training/claude',
  '/training/gemini',
  '/training/microsoft-copilot',
  '/training/ai-coding-for-business',
  '/resources',
  '/events',
  '/webinars',
  '/blog',
  '/digital-academy',
  '/fellowship',
  '/about-us',
  '/our-story',
  '/faq',
  '/contact',
  '/230k-by-2030',
  '/404',
] as const
const ROUTABLE_DOCUMENT_TYPES = ['marketingPage', 'post', 'category'] as const

function normalizePath(path: string) {
  if (path === '/') return path
  return `/${path.replace(/^\/+|\/+$/g, '')}`
}

function pathField(title = 'Original site path') {
  return defineField({
    name: 'path',
    title,
    type: 'string',
    description: 'Canonical path beginning with /. Do not add a trailing slash.',
    validation: (rule) =>
      rule
        .required()
        .regex(/^\/(?:[^/?#]+(?:\/[^/?#]+)*)?$/, { name: 'canonical site path' })
        .custom(async (value, context) => {
          if (!value || typeof value !== 'string') return true

          const path = normalizePath(value)
          if (CORE_PAGE_PATHS.includes(path as (typeof CORE_PAGE_PATHS)[number])) {
            return `${path} is owned by Astro. Add or edit that page in web/src/pages instead.`
          }

          const documentId = context.document?._id?.replace(/^drafts\./, '')
          if (!documentId) return true

          const client = context.getClient({ apiVersion: '2026-11-09' })
          const duplicateId = await client.fetch<string | null>(
            `*[\n              _type in $types &&\n              path == $path &&\n              !(_id in [$draftId, $publishedId])\n            ][0]._id`,
            {
              types: [...ROUTABLE_DOCUMENT_TYPES],
              path,
              draftId: `drafts.${documentId}`,
              publishedId: documentId,
            },
          )

          return duplicateId ? `${path} is already used by another routable document.` : true
        }),
  })
}

const seo = defineType({
  name: 'seo', title: 'Search and social', type: 'object',
  fields: [
    defineField({ name: 'title', title: 'SEO title', type: 'string' }),
    defineField({ name: 'description', title: 'Description', type: 'text', rows: 3 }),
    defineField({ name: 'canonicalUrl', title: 'Canonical URL', type: 'url' }),
    defineField({ name: 'socialImage', title: 'Social image', type: 'image', options: { hotspot: true } }),
    defineField({ name: 'noIndex', title: 'Hide from search engines', type: 'boolean', initialValue: false }),
  ],
})

const figure = defineType({
  name: 'figure', title: 'Image', type: 'image', options: { hotspot: true },
  fields: [
    defineField({ name: 'alt', title: 'Alternative text', type: 'string', description: 'Describe the image; leave empty only when it is decorative.' }),
    defineField({ name: 'caption', title: 'Caption', type: 'string' }),
    defineField({ name: 'sourceUrl', title: 'Original WordPress media URL', type: 'url' }),
  ],
})

const importedFigure = defineType({
  name: 'importedFigure', title: 'Imported image', type: 'object',
  description: 'A migrated image served from the site mirror. Replace this block with an Image to manage an uploaded asset in Sanity.',
  fields: [
    defineField({ name: 'sourceUrl', title: 'Original media URL', type: 'url', validation: rule => rule.required() }),
    defineField({ name: 'alt', title: 'Alternative text', type: 'string', description: 'Describe the image; leave empty only when it is decorative.' }),
    defineField({ name: 'caption', title: 'Caption', type: 'string' }),
  ],
  preview: { select: { alt: 'alt', caption: 'caption' }, prepare: ({ alt, caption }) => ({ title: caption || alt || 'Imported image', subtitle: 'Imported image' }) },
})

const video = defineType({
  name: 'videoEmbed', title: 'Video', type: 'object',
  fields: [
    defineField({ name: 'title', title: 'Title', type: 'string', validation: rule => rule.required() }),
    defineField({ name: 'url', title: 'Video or embed URL', type: 'url', validation: rule => rule.required() }),
    defineField({ name: 'poster', title: 'Poster image', type: 'figure' }),
    defineField({ name: 'captionUrl', title: 'Captions URL', type: 'url' }),
  ],
  preview: { select: { title: 'title', subtitle: 'url' } },
})

const contentTable = defineType({
  name: 'contentTable', title: 'Table', type: 'object',
  fields: [
    defineField({ name: 'caption', title: 'Caption', type: 'string' }),
    defineField({ name: 'headerRow', title: 'First row contains column headings', type: 'boolean', initialValue: true }),
    defineField({ name: 'rowHeaders', title: 'First column contains row headings', type: 'boolean', initialValue: false }),
    defineField({
      name: 'rows', title: 'Rows', type: 'array',
      of: [defineArrayMember({
        name: 'tableRow', title: 'Row', type: 'object',
        fields: [defineField({ name: 'cells', title: 'Cells', type: 'array', of: [defineArrayMember({ type: 'text', rows: 2 })], validation: rule => rule.required().min(1) })],
        preview: { select: { cells: 'cells' }, prepare: ({ cells }) => ({ title: Array.isArray(cells) ? cells.join(' | ') : 'Row' }) },
      })],
      validation: rule => rule.required().min(1),
    }),
  ],
  preview: { select: { title: 'caption' }, prepare: ({ title }) => ({ title: title || 'Table' }) },
})

const contentDivider = defineType({ name: 'contentDivider', title: 'Divider', type: 'object', fields: [defineField({ name: 'label', title: 'Editor label', type: 'string', description: 'Optional label for identifying this divider in Studio; not displayed on the site.' })], preview: { prepare: () => ({ title: 'Divider' }) } })
const listBoundary = defineType({ name: 'listBoundary', title: 'List separation', type: 'object', description: 'Keeps consecutive lists separate in the article.', fields: [defineField({ name: 'note', title: 'Note', type: 'string', hidden: true })], preview: { prepare: () => ({ title: 'List separation' }) } })

const richText = defineType({
  name: 'richText', title: 'Rich text', type: 'array',
  of: [
    defineArrayMember({
      type: 'block',
      styles: ['normal', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote'].map(value => ({ title: value === 'normal' ? 'Normal' : value === 'blockquote' ? 'Quote' : value.toUpperCase(), value })),
      marks: {
        annotations: [defineArrayMember({
          name: 'link', type: 'object', title: 'Link',
          fields: [
            defineField({ name: 'href', title: 'URL or site path', type: 'string', validation: rule => rule.required() }),
            defineField({ name: 'openInNewTab', title: 'Open in a new tab', type: 'boolean', initialValue: false }),
          ],
        })],
      },
    }),
    defineArrayMember({ type: 'figure' }),
    defineArrayMember({ type: 'importedFigure' }),
    defineArrayMember({ type: 'videoEmbed' }),
    defineArrayMember({ type: 'contentTable' }),
    defineArrayMember({ type: 'contentDivider' }),
    defineArrayMember({ type: 'listBoundary' }),
  ],
})

const sectionLink = defineType({
  name: 'sectionLink', title: 'Link', type: 'object',
  fields: [
    defineField({ name: 'label', title: 'Link text', type: 'string', validation: rule => rule.required() }),
    defineField({ name: 'href', title: 'URL or site path', type: 'string', description: 'Use a site path beginning with /, a page anchor beginning with #, or a full https:// URL.', validation: rule => rule.required().custom(value => !value || /^(\/(?!\/)|#|https?:\/\/|mailto:|tel:)/i.test(value.trim()) ? true : 'Enter a site path, anchor, or complete URL.') }),
  ],
})

const contentSection = defineType({
  name: 'contentSection', title: 'Content and image', type: 'object',
  fields: [
    defineField({ name: 'heading', title: 'Heading', type: 'string', validation: rule => rule.required() }),
    defineField({ name: 'body', title: 'Content', type: 'richText' }),
    defineField({ name: 'image', title: 'Image', type: 'figure' }),
    defineField({ name: 'imageSide', title: 'Image position', type: 'string', options: { list: [{ title: 'Right', value: 'right' }, { title: 'Left', value: 'left' }], layout: 'radio' }, initialValue: 'right' }),
    defineField({ name: 'tone', title: 'Background', type: 'string', options: { list: [{ title: 'White', value: 'light' }, { title: 'Soft purple', value: 'soft' }, { title: 'Dark purple', value: 'dark' }] }, initialValue: 'light' }),
    defineField({ name: 'link', title: 'Optional link', type: 'sectionLink' }),
  ],
  preview: { select: { title: 'heading' }, prepare: ({ title }) => ({ title: title || 'Content and image', subtitle: 'Content section' }) },
})

const featureSection = defineType({
  name: 'featureSection', title: 'Feature list', type: 'object',
  fields: [
    defineField({ name: 'heading', title: 'Heading', type: 'string', validation: rule => rule.required() }),
    defineField({ name: 'introduction', title: 'Introduction', type: 'text', rows: 3 }),
    defineField({ name: 'items', title: 'Features', type: 'array', validation: rule => rule.required().min(1), of: [defineArrayMember({
      name: 'featureItem', title: 'Feature', type: 'object', fields: [
        defineField({ name: 'title', title: 'Title', type: 'string', validation: rule => rule.required() }),
        defineField({ name: 'description', title: 'Description', type: 'text', rows: 3 }),
        defineField({ name: 'link', title: 'Optional link', type: 'sectionLink' }),
      ], preview: { select: { title: 'title' } },
    })] }),
  ],
  preview: { select: { title: 'heading' }, prepare: ({ title }) => ({ title: title || 'Feature list', subtitle: 'Feature section' }) },
})

const sharedFields = [
  defineField({ name: 'title', title: 'Title', type: 'string', validation: rule => rule.required() }),
  pathField(),
  defineField({ name: 'wordpressId', title: 'WordPress ID', type: 'number', readOnly: true }),
  defineField({ name: 'sourceUrl', title: 'Original WordPress URL', type: 'url', readOnly: true }),
  defineField({ name: 'seo', title: 'SEO', type: 'seo' }),
]

const marketingPage = defineType({
  name: 'marketingPage', title: 'Marketing landing page', type: 'document',
  description: 'Campaign and marketing pages rendered by Astro from Sanity content. Core website pages live in the Astro codebase.',
  fields: [
    ...sharedFields,
    defineField({ name: 'sections', title: 'Page sections', type: 'array', of: [defineArrayMember({ type: 'contentSection' }), defineArrayMember({ type: 'featureSection' })], components: { input: PreparedSectionsInput }, description: 'Adding sections replaces the entire imported page and rich-text content on the website. Recreate and review the whole page before publishing.' }),
    defineField({ name: 'body', title: 'Content', type: 'richText', components: { input: ImportedPostInput }, description: 'Adding content here replaces the entire imported WordPress page on the website. Copy and review all existing content before publishing.' }),
    defineField({ name: 'legacyHtml', title: 'Imported WordPress HTML', type: 'text', rows: 12, readOnly: true, description: 'Sanitized migration source. Replace with structured content as pages are redesigned.' }),
    defineField({ name: 'legacyTemplate', title: 'WordPress template', type: 'string', readOnly: true }),
  ],
  preview: { select: { title: 'title', subtitle: 'path' } },
})

const author = defineType({
  name: 'author', title: 'Author', type: 'document',
  fields: [
    defineField({ name: 'name', title: 'Name', type: 'string', validation: rule => rule.required() }),
    defineField({
      name: 'slug', title: 'Author archive URL', type: 'slug',
      description: 'New authors need a unique URL for their article archive. Imported authors retain their existing URLs.',
      options: { source: 'name', maxLength: 96 },
      readOnly: ({ document }) => Boolean(document?.wordpressId),
      validation: rule => rule.custom((value, context) => {
        if (context.document?.wordpressId) return true
        if (!value?.current) return 'Generate an archive URL for this author.'
        return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.current) || 'Use lowercase letters, numbers, and single hyphens.'
      }),
    }),
    defineField({ name: 'bio', title: 'Biography', type: 'text' }),
    defineField({ name: 'image', title: 'Photo', type: 'figure' }),
    defineField({ name: 'wordpressId', title: 'WordPress ID', type: 'number', readOnly: true }),
  ],
})

const category = defineType({
  name: 'category', title: 'Category', type: 'document',
  fields: [
    defineField({ name: 'title', title: 'Title', type: 'string', validation: rule => rule.required() }),
    pathField('Archive path'),
    defineField({ name: 'wordpressId', title: 'WordPress ID', type: 'number', readOnly: true }),
  ],
})

const tag = defineType({
  name: 'tag', title: 'Blog tag', type: 'document',
  fields: [
    defineField({ name: 'title', title: 'Title', type: 'string', validation: rule => rule.required() }),
    defineField({
      name: 'slug', title: 'Archive URL', type: 'slug', options: { source: 'title', maxLength: 96 },
      description: 'For an existing WordPress tag, use its existing URL slug to retain its archive.',
      validation: rule => rule.required().custom(value => !value?.current || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.current) || 'Use lowercase letters, numbers, and single hyphens.'),
    }),
  ],
  preview: { select: { title: 'title', subtitle: 'slug.current' } },
})

const post = defineType({
  name: 'post', title: 'Blog post', type: 'document',
  fields: [
    ...sharedFields,
    defineField({ name: 'publishedAt', title: 'Original publication date', type: 'datetime' }),
    defineField({ name: 'author', title: 'Author', type: 'reference', to: [{ type: 'author' }] }),
    defineField({ name: 'categories', title: 'Categories', type: 'array', of: [defineArrayMember({ type: 'reference', to: [{ type: 'category' }] })] }),
    defineField({ name: 'tags', title: 'Tags', type: 'array', of: [defineArrayMember({ type: 'reference', to: [{ type: 'tag' }] })], description: 'For an imported post, select every tag before enabling Sanity tags below.' }),
    defineField({ name: 'useSanityTags', title: 'Use these tags for this imported post', type: 'boolean', initialValue: false, hidden: ({ document }) => !document?.wordpressId, description: 'Turn on only after selecting all tags for this post. Until then, the original WordPress tags remain in use.' }),
    defineField({ name: 'excerpt', title: 'Excerpt', type: 'text', rows: 3 }),
    defineField({ name: 'heroImage', title: 'Featured image', type: 'figure' }),
    defineField({ name: 'legacyFeaturedImageUrl', title: 'Imported featured image URL', type: 'url', readOnly: true }),
    defineField({ name: 'body', title: 'Article', type: 'richText', components: { input: ImportedPostInput }, description: 'Adding content here replaces the entire imported WordPress article on the website. Copy and review all existing content before publishing.' }),
    defineField({ name: 'legacyHtml', title: 'Imported WordPress HTML', type: 'text', rows: 12, readOnly: true, description: 'Sanitized migration source. Replace with Portable Text after import review.' }),
  ],
  preview: { select: { title: 'title', subtitle: 'path', media: 'heroImage' } },
})

export const schemaTypes = [seo, figure, importedFigure, video, contentTable, contentDivider, listBoundary, richText, sectionLink, contentSection, featureSection, marketingPage, author, category, tag, post]
