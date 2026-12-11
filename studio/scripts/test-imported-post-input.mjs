import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { JSDOM } from 'jsdom'
import { transformWithOxc } from 'vite'

const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', { url: 'http://localhost/' })
globalThis.window = dom.window
globalThis.document = dom.window.document
globalThis.DOMParser = dom.window.DOMParser
globalThis.IS_REACT_ACT_ENVIRONMENT = true
Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true })

const componentPath = resolve(import.meta.dirname, '../schemaTypes/ImportedPostInput.tsx')
const require = createRequire(componentPath)
const React = require('react')
const { createRoot } = require('react-dom/client')
const { act } = React
let legacyHtml = ''
let documentType = 'post'
let sections = []
const sanity = { useFormValue: path => path[0] === 'legacyHtml' ? legacyHtml : path[0] === '_type' ? documentType : path[0] === 'sections' ? sections : undefined, set: value => ({ type: 'set', value }) }
const source = await readFile(componentPath, 'utf8')
const transformed = (await transformWithOxc(source, componentPath, {})).code
const compiled = transformed
  .replace(/import \{([^}]+)\} from "([^"]+)";/g, (_match, names, name) => `const {${names.replace(/\s+as\s+/g, ': ')}} = require(${JSON.stringify(name)});`)
  .replace('export function ImportedPostInput', 'function ImportedPostInput')
  .replace('import("../lib/convert-legacy-post.mjs")', 'Promise.resolve(require("../lib/convert-legacy-post.mjs"))')
  + '\nmodule.exports = { ImportedPostInput };\n'
const module = { exports: {} }
new Function('require', 'module', 'exports', compiled)(name => name === 'sanity' ? sanity : require(name), module, module.exports)
const { ImportedPostInput } = module.exports
const root = createRoot(document.getElementById('root'))
const changes = []
const props = { value: [], readOnly: false, onChange: patch => changes.push(patch), renderDefault: () => React.createElement('div', null, 'Editor') }
const render = async next => act(async () => root.render(React.createElement(ImportedPostInput, next)))
const click = async label => {
  const button = [...document.querySelectorAll('button')].find(item => item.textContent === label)
  assert(button, `Missing button: ${label}`)
  await act(async () => button.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true })))
}

try {
  legacyHtml = '<p>Hello <a href="/resources">resources</a>.</p>'
  await render(props)
  await click('Check imported article')
  assert.equal(changes.length, 0, 'Checking must not change the document')
  await click('Copy into draft for review')
  assert.equal(changes.length, 1)
  assert.equal(changes[0].type, 'set')
  assert(changes[0].value.some(block => block._type === 'block'))

  legacyHtml = '<p>Text</p><svg><path d="M0 0" /></svg>'
  await render({ ...props, value: [] })
  await click('Check imported article')
  assert.match(document.body.textContent, /Unsupported element: svg/)
  assert(![...document.querySelectorAll('button')].some(button => button.textContent === 'Copy into draft for review'))
  assert.equal(changes.length, 1, 'A warning must not change the document')

  legacyHtml = '<p>Original</p>'
  await render(props)
  await click('Check imported article')
  legacyHtml = '<p>Changed elsewhere</p>'
  await render(props)
  assert.match(document.body.textContent, /source changed/i)
  assert(![...document.querySelectorAll('button')].some(button => button.textContent === 'Copy into draft for review'))

  await render({ ...props, value: [{ _key: 'existing' }] })
  assert(!document.body.textContent.includes('Check imported article'))
  await render({ ...props, readOnly: true })
  assert(!document.body.textContent.includes('Check imported article'))

  documentType = 'marketingPage'
  legacyHtml = '<h1>Page headline</h1><p>A clear explanation.</p>'
  await render(props)
  await click('Check imported page')
  assert.equal(changes.length, 1, 'Checking a page must not change the document')
  await click('Copy into draft for review')
  assert.equal(changes.length, 2)
  assert(changes[1].value.some(block => block._type === 'block' && block.style === 'h2'), 'The imported page heading must not create a second h1')

  await render(props)
  await click('Check imported page')
  sections = [{ _key: 'existing', _type: 'contentSection' }]
  await render(props)
  assert(!document.body.textContent.includes('Copy into draft for review'), 'Existing page sections must block replacement')
  assert.equal(changes.length, 2)
  console.log('Imported content checks passed: preview, explicit draft copy, warnings, stale source, existing content, read-only mode, page headings, and section protection.')
} finally {
  await act(async () => root.unmount())
  dom.window.close()
}
