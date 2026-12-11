import assert from 'node:assert/strict'
import { createServer } from 'vite'

const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false } })
try {
  const { normalizeLegacyHtml } = await vite.ssrLoadModule('./src/lib/legacy-html.ts')
  const svg = '<svg aria-hidden="true"><path d="M0 0"></path></svg>'
  const source = `<ul><li>Home</li><li>${svg}</li></ul><p>Master Change.</p>${svg}<h2>Company details</h2><p>Overview and competencies.</p>${svg}${svg}<a tabindex="0">Action-Oriented</a><ul><li>Practical skills.</li></ul>`
  const output = normalizeLegacyHtml(source, '/capabilities')
  assert(output.includes('<p>Master Change.</p>'))
  assert(output.includes('<h2>Company details</h2>'))
  assert(output.includes('<p>Overview and competencies.</p>'))
  assert(output.includes('<h3>Action-Oriented</h3>'))
  assert(output.includes('Practical skills.'))
  console.log('Capabilities cleanup preserves content before the accordion icons.')
} finally {
  await vite.close()
}
