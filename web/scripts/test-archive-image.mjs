import assert from 'node:assert/strict'
import { selectArchiveImage } from '../src/lib/archive-image.ts'

const localize = url => url.replace('https://digitalcommand.co', '')
const fallbackHtml = '<img src="data:image/gif;base64,AA==" data-src="https://digitalcommand.co/wp-content/first.jpg"><img src="/wp-content/second.jpg">'
assert.equal(selectArchiveImage({ fallbackHtml }, localize), '/wp-content/first.jpg')
assert.equal(selectArchiveImage({ hasStructuredBody: true, fallbackHtml }, localize), null)
assert.equal(selectArchiveImage({ hasStructuredBody: true, firstBodyImage: { sourceUrl: '/structured.jpg' }, fallbackHtml }, localize), '/structured.jpg')
assert.equal(selectArchiveImage({ heroImage: { asset: { url: 'https://cdn.example/featured.jpg' } }, firstBodyImage: { sourceUrl: '/structured.jpg' }, fallbackHtml }, localize), 'https://cdn.example/featured.jpg')
assert.equal(selectArchiveImage({ fallbackHtml: '<img src="javascript:alert(1)">' }, localize), null)
console.log('Archive image selection respects featured, structured, and imported content precedence.')
