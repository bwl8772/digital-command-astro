import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { isCorePagePath, normalizeSitePath } from './paths'

export interface ExportedDocument {
  _type: 'post' | 'marketingPage'
  wordpressId: number | null
  title: string
  path: string
  excerpt: string
  publishedAt: string | null
  legacyHtml: string
  imageUrl: string | null
}

const exportRoot = resolve(process.cwd(), '../migration/wordpress-export')

function renderedText(value: unknown) {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object' && 'rendered' in value) {
    const rendered = (value as { rendered?: unknown }).rendered
    return typeof rendered === 'string' ? rendered : ''
  }
  return ''
}

function decodeText(value: string) {
  return value
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCharCode(parseInt(code, 16)))
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&hellip;/gi, '…')
    .replace(/\s+/g, ' ')
    .trim()
}

function localizeHtml(html: string) {
  return html
    .replace(/https?:\/\/(?:www\.)?digitalcommand\.co/gi, '')
    .replace(/href=(['"])\1/g, 'href=$1/$1')
}

function sitePath(record: Record<string, unknown>) {
  const link = typeof record.link === 'string' ? record.link : ''
  const slug = typeof record.slug === 'string' ? record.slug : ''
  if (link) {
    try {
      return normalizeSitePath(new URL(link, 'https://digitalcommand.co').pathname)
    } catch {
      return normalizeSitePath(link)
    }
  }
  return slug ? normalizeSitePath(slug) : ''
}

function toDocument(record: Record<string, unknown>, type: ExportedDocument['_type']): ExportedDocument | null {
  if (record.status && record.status !== 'publish') return null
  const path = sitePath(record)
  if (!path || path === '/' || isCorePagePath(path)) return null

  const html = localizeHtml(renderedText(record.content))
  const imageMatch = html.match(/<img[^>]+src=["']([^"']+)["']/i)

  return {
    _type: type,
    wordpressId: typeof record.id === 'number' ? record.id : null,
    title: decodeText(renderedText(record.title)) || 'Digital Command',
    path,
    excerpt: decodeText(renderedText(record.excerpt)),
    publishedAt: typeof record.date === 'string' ? record.date : null,
    legacyHtml: html,
    imageUrl: imageMatch?.[1] ?? null,
  }
}

function readExport(directory: string, type: ExportedDocument['_type']) {
  const folder = resolve(exportRoot, directory)
  return readdirSync(folder)
    .filter((name) => name.endsWith('.json'))
    .map((name) => {
      const parsed = JSON.parse(readFileSync(resolve(folder, name), 'utf8')) as Record<string, unknown>
      const record = parsed.post && typeof parsed.post === 'object'
        ? parsed.post as Record<string, unknown>
        : parsed.page && typeof parsed.page === 'object'
          ? parsed.page as Record<string, unknown>
          : parsed
      return toDocument(record, type)
    })
    .filter((document): document is ExportedDocument => Boolean(document))
}

let documents: ExportedDocument[] | null = null

export function getExportedDocuments() {
  if (!documents) {
    const items = [
      ...readExport('posts', 'post'),
      ...readExport('pages', 'marketingPage'),
    ]
    const byPath = new Map<string, ExportedDocument>()
    for (const item of items) {
      const existing = byPath.get(item.path)
      if (existing) {
        throw new Error(`Export route collision at ${item.path}: ${existing._type} and ${item._type}`)
      }
      byPath.set(item.path, item)
    }
    documents = [...byPath.values()]
  }
  return documents
}

export function getExportedPosts() {
  return getExportedDocuments()
    .filter((document) => document._type === 'post')
    .sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))
}

export function getExportedDocument(path: string) {
  const normalized = normalizeSitePath(path)
  return getExportedDocuments().find((document) => document.path === normalized) ?? null
}
