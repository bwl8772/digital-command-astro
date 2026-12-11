const originalCareerForecast = 'By 2025, automation is expected to displace 85 million jobs, yet this transformation also unveils unprecedented opportunities.'
const originalAiForecast = /In fact, 85 million jobs globally could be displaced by automation, while 97 million new roles are projected to emerge as AI transforms workflows and job functions\u200b?\./g
const reportUrl = 'https://www.weforum.org/publications/the-future-of-jobs-report-2020/executive-summary'

/** Contextualize a dated projection without modifying the original Sanity data. */
export function contextualizeHistoricalForecast(value: string, html = false) {
  const source = html ? `<a href="${reportUrl}">World Economic Forum</a>` : 'World Economic Forum'
  const correction = `In 2020, the ${source} projected that shifts between people and machines could displace 85 million jobs and create 97 million roles by 2025. This was a forecast, not a count of jobs lost.`
  return value.replaceAll(originalCareerForecast, correction).replace(originalAiForecast, correction)
}
