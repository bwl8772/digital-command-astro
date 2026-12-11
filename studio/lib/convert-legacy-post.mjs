import { htmlToPortableText } from '@portabletext/html'

const cleanText = value => value.replace(/\s+/g, '')
const cellText = cell => {
  const copy = cell.cloneNode(true)
  for (const br of copy.querySelectorAll('br')) br.replaceWith('\n')
  return copy.textContent.trim()
}

export function convertLegacyPost(html, parseHtml = value => new DOMParser().parseFromString(value, 'text/html')) {
  const document = parseHtml(html)
  const warnings = []
  for (const tag of ['iframe', 'video', 'audio', 'svg', 'script', 'form']) {
    if (document.querySelector(tag)) warnings.push(`Unsupported element: ${tag}`)
  }
  if (document.querySelector('figure a[href], a[href] img')) warnings.push('Linked image requires manual review')
  if ([...document.querySelectorAll('img')].some(image => {
    try { return !['http:', 'https:'].includes(new URL(image.getAttribute('src') || image.getAttribute('data-src') || '').protocol) }
    catch { return true }
  })) warnings.push('An image has no absolute HTTP or HTTPS source')
  const linkTargets = new Map()
  const linkTargetsByText = new Map()
  const meaningfulLinks = [...document.querySelectorAll('a[href]')].filter(link => link.textContent.trim() || link.querySelector('img, svg'))
  for (const link of meaningfulLinks) {
    const href = link.getAttribute('href')
    const targets = linkTargets.get(href) || new Set()
    targets.add(link.getAttribute('target') || '_self')
    linkTargets.set(href, targets)
    const key = JSON.stringify([href, cleanText(link.textContent)])
    const textTargets = linkTargetsByText.get(key) || new Set()
    textTargets.add(link.getAttribute('target') || '_self')
    linkTargetsByText.set(key, textTargets)
  }
  if ([...document.querySelectorAll('figure')].some(figure => figure.querySelectorAll('img').length !== 1 && !(!figure.querySelector('img') && figure.querySelector('table')))) warnings.push('Figure without exactly one image requires manual review')
  if (document.querySelector('table a, table img, table [colspan], table [rowspan]')) warnings.push('Complex table requires manual review')
  const rules = [{
    deserialize(element, _next, createBlock) {
      if (element.hasAttribute?.('data-dc-list-boundary')) return createBlock({ _type: 'listBoundary' })
      if (element.tagName === 'HR') return createBlock({ _type: 'contentDivider' })
      if (element.tagName === 'FIGURE' || element.tagName === 'IMG') {
        const image = element.tagName === 'IMG' ? element : element.querySelector('img')
        if (!image) return undefined
        return createBlock({ _type: 'importedFigure', sourceUrl: image.getAttribute('src') || image.getAttribute('data-src') || '', alt: image.getAttribute('alt') || '', ...(element.querySelector('figcaption')?.textContent.trim() ? { caption: element.querySelector('figcaption').textContent.trim() } : {}) })
      }
      if (element.tagName === 'TABLE') {
        const rows = [...element.querySelectorAll('tr')]
        const headerRow = Boolean(rows[0]?.closest('thead') || rows[0]?.querySelector('th'))
        const body = headerRow ? rows.slice(1) : rows
        const rowHeaders = body.length > 0 && body.every(row => row.firstElementChild?.tagName === 'TH' || row.firstElementChild?.querySelector('strong'))
        return createBlock({ _type: 'contentTable', headerRow, rowHeaders, rows: rows.map(row => ({ _type: 'tableRow', _key: crypto.randomUUID(), cells: [...row.children].filter(cell => ['TD', 'TH'].includes(cell.tagName)).map(cellText) })) })
      }
      return undefined
    },
  }]
  const parseWithListBoundaries = value => {
    const parsed = parseHtml(value)
    for (const list of [...parsed.querySelectorAll('ul, ol')]) {
      if (!['UL', 'OL'].includes(list.nextElementSibling?.tagName)) continue
      const boundary = parsed.createElement('div')
      boundary.setAttribute('data-dc-list-boundary', '')
      list.after(boundary)
    }
    return parsed
  }
  const body = htmlToPortableText(html, { parseHtml: parseWithListBoundaries, rules })
  let ambiguousTarget = false
  for (const block of body) {
    for (const mark of block.markDefs || []) {
      if (mark._type !== 'link') continue
      const text = (block.children || []).filter(span => span.marks?.includes(mark._key)).map(span => span.text || '').join('')
      const targets = linkTargetsByText.get(JSON.stringify([mark.href, cleanText(text)])) || linkTargets.get(mark.href)
      if (!targets || targets.size !== 1 || ![...targets].every(target => ['_blank', '_self'].includes(target))) ambiguousTarget = true
      else if (targets.has('_blank')) mark.openInNewTab = true
    }
  }
  if (ambiguousTarget) warnings.push('Ambiguous link target behavior requires manual review')
  const outputText = body.map(block => block._type === 'block' ? (block.children || []).map(span => span.text || '').join('') : block._type === 'importedFigure' ? block.caption || '' : block._type === 'contentTable' ? (block.rows || []).map(row => row.cells.join('')).join('') : '').join('')
  if (cleanText(document.body.textContent) !== cleanText(outputText)) warnings.push('Text or ordering differs from source')
  const inputLinks = meaningfulLinks.map(link => link.getAttribute('href')).sort()
  const outputLinks = body.flatMap(block => block._type === 'block' ? (block.markDefs || []).filter(mark => mark._type === 'link').map(mark => mark.href) : []).sort()
  if (JSON.stringify(inputLinks) !== JSON.stringify(outputLinks)) warnings.push('Links differ from source')
  const inputImages = [...document.querySelectorAll('img')].map(image => image.getAttribute('src') || image.getAttribute('data-src') || '').sort()
  const outputImages = body.filter(block => block._type === 'importedFigure').map(figure => figure.sourceUrl).sort()
  if (JSON.stringify(inputImages) !== JSON.stringify(outputImages)) warnings.push('Images differ from source')
  return { warnings, body }
}
