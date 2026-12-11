import { readFile } from 'node:fs/promises'
import { JSDOM } from 'jsdom'

// Compare the local candidate to the unchanged capture; this does not inspect
// or change the published Sanity document.
const snapshot = JSON.parse(await readFile(new URL('../../web/src/content/core/faq.json', import.meta.url), 'utf8'))
const draft = JSON.parse(await readFile(new URL('../../migration/sanity/core/faq-draft.json', import.meta.url), 'utf8'))
const document = new JSDOM(snapshot.body).window.document
const questions = draft.sections.flatMap(section => section.questions || [])
const clean = text => text.replace(/\s+/g, ' ').trim()
const errors = []
if (questions.length !== 20) errors.push(`Expected 20 FAQ questions, found ${questions.length}.`)

for (const item of questions) {
  const matches = [...document.querySelectorAll('a')].filter(link => clean(link.textContent) === item.question)
  if (matches.length !== 1) {
    errors.push(`Expected one source question for ${item.question}; found ${matches.length}.`)
    continue
  }
  const answer = matches[0].closest('p')?.nextElementSibling
  if (!answer) { errors.push(`Missing source answer for ${item.question}.`); continue }
  const sourceText = clean(answer.textContent)
  const draftText = clean((item.answer || []).flatMap(block => (block.children || []).map(span => span.text || '')).join(''))
  if (sourceText !== draftText) errors.push(`Answer text differs for ${item.question}.`)
  const sourceLinks = [...answer.querySelectorAll('a[href]')].map(link => [link.getAttribute('href'), link.getAttribute('target') || '_self'])
  const draftLinks = (item.answer || []).flatMap(block => (block.markDefs || []).filter(mark => mark._type === 'link').map(mark => [mark.href, mark.openInNewTab ? '_blank' : '_self']))
  if (JSON.stringify(sourceLinks) !== JSON.stringify(draftLinks)) errors.push(`Answer links differ for ${item.question}.`)
}

if (errors.length) {
  for (const error of errors) console.error(error)
  process.exitCode = 1
} else console.log(`Compared ${questions.length} FAQ questions, answers, and link targets with the saved WordPress capture.`)
