import assert from 'node:assert/strict'
import { contextualizeHistoricalForecast } from '../src/lib/historical-forecast.ts'

const career = 'By 2025, automation is expected to displace 85 million jobs, yet this transformation also unveils unprecedented opportunities.'
const ai = 'In fact, 85 million jobs globally could be displaced by automation, while 97 million new roles are projected to emerge as AI transforms workflows and job functions\u200b.'
for (const source of [career, ai]) {
  const html = contextualizeHistoricalForecast(`<p>${source}</p>`, true)
  assert.match(html, /In 2020/)
  assert.match(html, /<a href="https:\/\/www\.weforum\.org\/publications\/the-future-of-jobs-report-2020\/executive-summary">World Economic Forum<\/a>/)
  assert.match(html, /forecast, not a count/)
  assert(!html.includes(source))
}
assert.equal(contextualizeHistoricalForecast('An unrelated projection.'), 'An unrelated projection.')
assert(!contextualizeHistoricalForecast(career).includes('<a'))
console.log('Historical forecast context and source link checks passed.')
