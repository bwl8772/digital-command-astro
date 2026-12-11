import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { convertLegacyPost } from '../lib/convert-legacy-post.mjs'

const html = '<p><a href="http://command academy">Digital Command Academy</a> <a href="#">Digital Command</a> <a href="#">Other action</a></p>'
const result = convertLegacyPost(html, value => new JSDOM(value).window.document)
assert.deepEqual(result.warnings, [])
const links = result.body.flatMap(block => (block.markDefs || []).filter(mark => mark._type === 'link').map(mark => mark.href))
assert.deepEqual(links.sort(), ['#', '/', '/digital-academy'].sort())
const contact = convertLegacyPost('<p><a href="tel:%2019802022906">Call</a> <a href="mailto: info@digitalcommand.co">Email</a></p>', value => new JSDOM(value).window.document)
assert.deepEqual(contact.warnings, [])
assert.deepEqual(contact.body.flatMap(block => (block.markDefs || []).map(mark => mark.href)).sort(), ['mailto:info@digitalcommand.co', 'tel:+19802022906'])
const imageLink = convertLegacyPost('<figure><a href="/guide.pdf" target="_blank" aria-label="Download the guide"><img src="https://example.com/cover.png" alt="Guide cover"></a><figcaption>Guide</figcaption></figure>', value => new JSDOM(value).window.document)
assert.deepEqual(imageLink.warnings, [])
assert.equal(imageLink.body[0].linkHref, '/guide.pdf')
assert.equal(imageLink.body[0].linkLabel, 'Download the guide')
assert.equal(imageLink.body[0].openInNewTab, true)
const unlabelled = convertLegacyPost('<a href="/guide"><img src="https://example.com/cover.png" alt=""></a>', value => new JSDOM(value).window.document)
assert(unlabelled.warnings.includes('Image link needs an accessible label'))
const breadcrumb = '<ul><li>Home</li><li><svg aria-hidden="true"><path d="M0 0"/></svg></li></ul><p>Policy text</p>'
const policy = convertLegacyPost(breadcrumb, value => new JSDOM(value).window.document)
assert.deepEqual(policy.warnings, [])
assert.equal(policy.body.flatMap(block => block.children || []).map(span => span.text).join(''), 'Policy text')
const meaningfulSvg = convertLegacyPost('<p>Policy</p><svg><title>Chart</title></svg>', value => new JSDOM(value).window.document)
assert(meaningfulSvg.warnings.includes('Unsupported element: svg'))
const formatted = convertLegacyPost('<h2>A <em>heading</em></h2><p><strong>Bold</strong> and <em>italic</em></p><ul><li>One<ol><li>Nested</li></ol></li><li>Two</li></ul>', value => new JSDOM(value).window.document)
assert.deepEqual(formatted.warnings, [])
const unsupported = convertLegacyPost('<h1>Heading</h1><p style="text-align:center;color:red"><u>Underlined</u></p><ol start="4"><li>Four</li></ol>', value => new JSDOM(value).window.document)
for (const warning of ['Top-level heading requires manual review', 'Underlined text requires manual review', 'Text alignment requires manual review', 'Inline text styling requires manual review', 'Custom list numbering requires manual review']) assert(unsupported.warnings.includes(warning), `Missing warning: ${warning}`)
const oldForecast = convertLegacyPost('<p>By 2025, automation is expected to displace 85 million jobs, yet this transformation also unveils unprecedented opportunities.</p>', value => new JSDOM(value).window.document)
assert(oldForecast.warnings.includes('Historical jobs forecast requires editorial review'))
console.log('Conversion preserves targeted link repairs and leaves unrelated placeholders unchanged.')
