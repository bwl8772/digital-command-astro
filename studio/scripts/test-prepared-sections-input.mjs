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
  values = { path: '/academy/shift', noIndex: false }
  await render(props)
  assert(document.querySelector('textarea')?.disabled, 'Indexable pages must not import')
  values = { path: '/academy/shift', noIndex: true, legacyHtml: '<p>Existing</p>' }
  await render(props)
  assert(!document.querySelector('textarea'), 'Existing content must not be replaced')
  await render({ ...props, readOnly: true })
  assert(!document.querySelector('textarea'), 'Read-only inputs must not offer import')
  console.log('Prepared sections checks passed: explicit copy, path changes, noindex, existing content, and read-only mode.')
} finally {
  await act(async () => root.unmount())
  dom.window.close()
}
