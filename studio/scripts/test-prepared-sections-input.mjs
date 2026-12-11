import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { JSDOM } from 'jsdom'
import { transformWithOxc } from 'vite'

const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', { url: 'http://localhost/' })
globalThis.window = dom.window
globalThis.document = dom.window.document
globalThis.IS_REACT_ACT_ENVIRONMENT = true
Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true })
const componentPath = resolve(import.meta.dirname, '../schemaTypes/PreparedSectionsInput.tsx')
const require = createRequire(componentPath)
const React = require('react')
const { createRoot } = require('react-dom/client')
const { act } = React
let values = { path: '/academy/shift', noIndex: true }
const sanity = { useFormValue: path => path.join('.') === 'seo.noIndex' ? values.noIndex : values[path[0]], set: value => ({ type: 'set', value }) }
const transformed = (await transformWithOxc(await readFile(componentPath, 'utf8'), componentPath, {})).code
const compiled = transformed.replace(/import \{([^}]+)\} from "([^"]+)";/g, (_m, names, name) => `const {${names.replace(/\s+as\s+/g, ': ')}} = require(${JSON.stringify(name)});`)
  .replace('export function PreparedSectionsInput', 'function PreparedSectionsInput') + '\nmodule.exports = { PreparedSectionsInput };\n'
const module = { exports: {} }
new Function('require', 'module', 'exports', compiled)(name => name === 'sanity' ? sanity : require(name), module, module.exports)
const root = createRoot(document.getElementById('root'))
const changes = []
const props = { value: [], readOnly: false, onChange: patch => changes.push(patch), renderDefault: () => React.createElement('div', null, 'Editor') }
const render = async next => act(async () => root.render(React.createElement(module.exports.PreparedSectionsInput, next)))
const click = async label => {
  const button = [...document.querySelectorAll('button')].find(item => item.textContent === label)
  assert(button && !button.disabled, `Missing or disabled button: ${label}`)
  await act(async () => button.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true })))
}
const enter = async value => {
  const textarea = document.querySelector('textarea')
  await act(async () => {
    Object.getOwnPropertyDescriptor(dom.window.HTMLTextAreaElement.prototype, 'value').set.call(textarea, value)
    textarea.dispatchEvent(new dom.window.Event('input', { bubbles: true }))
  })
}

try {
  const candidate = await readFile(resolve(import.meta.dirname, '../../migration/sanity/academy/shift-draft.json'), 'utf8')
  await render(props)
  await enter(candidate)
  await click('Check prepared sections')
  assert.equal(changes.length, 0, 'Checking must not change a document')
  values = { ...values, path: '/another-page' }
  await render(props)
  assert(document.querySelector('button:last-child')?.disabled, 'A changed path must disable copying')
  values = { ...values, path: '/academy/shift' }
  await render(props)
  await click('Copy sections into draft')
  assert.equal(changes.length, 1)
  assert.equal(changes[0].type, 'set')
  assert(changes[0].value.length > 0)
  values = { path: '/', noIndex: true }
  await render(props)
  const home = JSON.parse(await readFile(resolve(import.meta.dirname, '../../migration/sanity/core/home-draft.json'), 'utf8'))
  await enter(JSON.stringify(home))
  await click('Check prepared sections')
  assert(document.body.textContent.includes('Your Partners in Seamless Digital Transition'), 'A first-position hero should be accepted')
  const hero = home.sections.shift()
  home.sections.push(hero)
  await enter(JSON.stringify(home))
  await click('Check prepared sections')
  assert(document.querySelector('[role="alert"]')?.textContent.includes('hero must be first'), 'A misplaced hero must be rejected')
  values = { path: '/academy/shift', noIndex: false }
  await render(props)
  assert(document.querySelector('textarea')?.disabled, 'Indexable pages must not import')
  values = { path: '/calendar', noIndex: true, legacyHtml: '<p>Existing</p>' }
  await render(props)
  assert(document.body.textContent.includes('original HTML remains saved'), 'Imported HTML must be explained before copying')
  const calendar = await readFile(resolve(import.meta.dirname, '../../migration/sanity/landing/calendar-draft.json'), 'utf8')
  await enter(calendar)
  await click('Check prepared sections')
  await click('Copy sections into draft')
  assert.equal(changes.length, 2, 'A checked replacement may be copied without erasing imported HTML')
  values = { path: '/fieldguide', noIndex: true, legacyHtml: '<p>Existing</p>' }
  await render(props)
  const fieldGuide = await readFile(resolve(import.meta.dirname, '../../migration/sanity/landing/fieldguide-draft.json'), 'utf8')
  await enter(fieldGuide)
  await click('Check prepared sections')
  await click('Copy sections into draft')
  assert.equal(changes.length, 3, 'A prepared image gallery can be copied into a draft')
  values = { path: '/expense', noIndex: true, legacyHtml: '<p>Existing</p>' }
  await render(props)
  const expense = await readFile(resolve(import.meta.dirname, '../../migration/sanity/landing/expense-draft.json'), 'utf8')
  await enter(expense)
  await click('Check prepared sections')
  await click('Copy sections into draft')
  assert.equal(changes.length, 4, 'A prepared copyable-text section can be copied into a draft')
  values = { path: '/academy/shift', noIndex: true, body: [{ _type: 'block' }] }
  await render(props)
  assert(!document.querySelector('textarea'), 'Existing structured content must not be replaced')
  await render({ ...props, readOnly: true })
  assert(!document.querySelector('textarea'), 'Read-only inputs must not offer import')
  console.log('Prepared sections checks passed: explicit copy, path changes, noindex, imported HTML, existing structured content, and read-only mode.')
} finally {
  await act(async () => root.unmount())
  dom.window.close()
}
