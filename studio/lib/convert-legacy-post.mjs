import { htmlToPortableText } from '@portabletext/html'

const cleanText = value => value.replace(/\s+/g, '')
// Match the targeted repairs already applied to imported HTML at render time.
const normalizedLink = (href, text) => {
  if (/^https?:\/\/command\s+academy\/?$/i.test(href || '')) return '/digital-academy'
  if (href === '#' && cleanText(text || '') === 'DigitalCommand') return '/'
  if (/^tel:%2019802022906$/i.test(href || '')) return 'tel:+19802022906'
  if (/^mailto:\s+info@digitalcommand\.co$/i.test(href || '')) return 'mailto:info@digitalcommand.co'
  return href
}
const cellText = cell => {
  const copy = cell.cloneNode(true)
  for (const br of copy.querySelectorAll('br')) br.replaceWith('\n')
  return copy.textContent.trim()
}

export function convertLegacyPost(html, parseHtml = value => new DOMParser().parseFromString(value, 'text/html')) {
  const document = parseHtml(html)
  // The live Astro renderer removes this exact captured Elementor breadcrumb.
  // Keep other lists and SVGs for manual review rather than dropping content.
  const breadcrumb = document.body.firstElementChild
  const breadcrumbItems = breadcrumb?.tagName === 'UL' ? [...breadcrumb.children] : []
  if (breadcrumbItems.length === 2 && breadcrumbItems.every(item => item.tagName === 'LI') && breadcrumbItems[0].textContent.trim() === 'Home' && breadcrumbItems[1].textContent.trim() === '' && breadcrumbItems[1].children.length === 1 && breadcrumbItems[1].firstElementChild?.tagName.toLowerCase() === 'svg' && breadcrumbItems[1].firstElementChild.getAttribute('aria-hidden') === 'true') {
    breadcrumb.remove()
    html = document.body.innerHTML
  }
  const warnings = []
  for (const tag of ['iframe', 'video', 'audio', 'svg', 'script', 'form']) {
    if (document.querySelector(tag)) warnings.push(`Unsupported element: ${tag}`)
  }
  // The page template already provides the h1, and the Studio rich-text
  // schema intentionally starts at h2. Never silently create an invalid h1.
  if (document.querySelector('h1')) warnings.push('Top-level heading requires manual review')
  if (document.querySelector('u, ins, [style*="underline" i]')) warnings.push('Underlined text requires manual review')
  if (document.querySelector('[align], [style*="text-align" i]')) warnings.push('Text alignment requires manual review')
  const textStyleProperties = ['font-size', 'font-weight', 'font-style', 'font-variant', 'letter-spacing', 'text-transform', 'color', 'background-color', 'text-decoration']
  if ([...document.querySelectorAll('[style]')].some(element => element.textContent?.trim() && textStyleProperties.some(property => element.style?.getPropertyValue(property)))) warnings.push('Inline text styling requires manual review')
  if (document.querySelector('ol[start], ol[reversed], li[value]')) warnings.push('Custom list numbering requires manual review')
  if (/By 2025, automation is expected to displace 85 million jobs|85 million jobs globally could be displaced by automation, while 97 million new roles are projected to emerge as AI/.test(document.body.textContent || '')) warnings.push('Historical jobs forecast requires editorial review')
  const imageLinks = [...document.querySelectorAll('a[href] img')].map(image => image.closest('a'))
  const simpleImageLink = link => link.querySelectorAll('img').length === 1 && !link.textContent.trim() && link.children.length === 1 && link.firstElementChild?.tagName === 'IMG'
  if (imageLinks.some(link => !simpleImageLink(link))) warnings.push('Complex linked image requires manual review')
  if (imageLinks.some(link => !['_self', '_blank'].includes(link.getAttribute('target') || '_self'))) warnings.push('Ambiguous image link target requires manual review')
  if (imageLinks.some(link => link.getAttribute('href') !== '#' && !link.getAttribute('aria-label')?.trim() && !link.querySelector('img')?.getAttribute('alt')?.trim())) warnings.push('Image link needs an accessible label')
  if (imageLinks.some(link => !/^(?:#|\/|https?:\/\/|mailto:|tel:)/i.test(link.getAttribute('href') || ''))) warnings.push('Image link destination requires manual review')
  if ([...document.querySelectorAll('img')].some(image => {
    try { return !['http:', 'https:'].includes(new URL(image.getAttribute('src') || image.getAttribute('data-src') || '').protocol) }
    catch { return true }
  })) warnings.push('An image has no absolute HTTP or HTTPS source')
  const linkTargets = new Map()
  const linkTargetsByText = new Map()
  const meaningfulLinks = [...document.querySelectorAll('a[href]')].filter(link => (link.textContent.trim() || link.querySelector('img, svg')) && !(link.getAttribute('href') === '#' && !link.textContent.trim() && link.querySelector('img')))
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
      if (element.tagName === 'FIGURE' || element.tagName === 'IMG' || (element.tagName === 'A' && element.querySelector('img') && simpleImageLink(element))) {
        const image = element.tagName === 'IMG' ? element : element.querySelector('img')
        if (!image) return undefined
        const link = image.closest('a[href]')
        const href = link?.getAttribute('href')
        return createBlock({ _type: 'importedFigure', sourceUrl: image.getAttribute('src') || image.getAttribute('data-src') || '', alt: image.getAttribute('alt') || '', ...(element.querySelector('figcaption')?.textContent.trim() ? { caption: element.querySelector('figcaption').textContent.trim() } : {}), ...(href && href !== '#' ? { linkHref: normalizedLink(href, ''), ...(link.getAttribute('aria-label')?.trim() ? { linkLabel: link.getAttribute('aria-label').trim() } : {}), ...(link.getAttribute('target') === '_blank' ? { openInNewTab: true } : {}) } : {}) })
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
      mark.href = normalizedLink(mark.href, text)
    }
  }
  if (ambiguousTarget) warnings.push('Ambiguous link target behavior requires manual review')
  const outputText = body.map(block => block._type === 'block' ? (block.children || []).map(span => span.text || '').join('') : block._type === 'importedFigure' ? block.caption || '' : block._type === 'contentTable' ? (block.rows || []).map(row => row.cells.join('')).join('') : '').join('')
  if (cleanText(document.body.textContent) !== cleanText(outputText)) warnings.push('Text or ordering differs from source')
  const inputLinks = meaningfulLinks.map(link => normalizedLink(link.getAttribute('href'), link.textContent)).sort()
  const outputLinks = body.flatMap(block => block._type === 'block' ? (block.markDefs || []).filter(mark => mark._type === 'link').map(mark => mark.href) : block._type === 'importedFigure' && block.linkHref ? [block.linkHref] : []).sort()
  if (JSON.stringify(inputLinks) !== JSON.stringify(outputLinks)) warnings.push('Links differ from source')
  const inputImages = [...document.querySelectorAll('img')].map(image => image.getAttribute('src') || image.getAttribute('data-src') || '').sort()
  const outputImages = body.filter(block => block._type === 'importedFigure').map(figure => figure.sourceUrl).sort()
  if (JSON.stringify(inputImages) !== JSON.stringify(outputImages)) warnings.push('Images differ from source')
  // Check hierarchy and emphasis too: matching the plain text alone can hide
  // a lost heading level, list nesting, or formatting. Table formatting is
  // represented separately by the table block and is reviewed independently.
  const headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')]
    .filter(heading => !heading.closest('table'))
    .map(heading => [heading.tagName.toLowerCase(), cleanText(heading.textContent)])
  const convertedHeadings = body.filter(block => block._type === 'block' && /^h[1-6]$/.test(block.style || ''))
    .map(block => [block.style, cleanText((block.children || []).map(child => child.text || '').join(''))])
  if (JSON.stringify(headings) !== JSON.stringify(convertedHeadings)) warnings.push('Heading levels differ from source')
  const listItems = [...document.querySelectorAll('li')].filter(item => !item.closest('table')).map(item => {
    const list = item.parentElement
    let level = 0
    for (let parent = list; parent && parent !== document.body; parent = parent.parentElement) if (['UL', 'OL'].includes(parent.tagName)) level++
    return [list?.tagName === 'OL' ? 'number' : 'bullet', level]
  })
  const convertedItems = body.filter(block => block._type === 'block' && block.listItem).map(block => [block.listItem, block.level || 1])
  if (JSON.stringify(listItems) !== JSON.stringify(convertedItems)) warnings.push('List structure differs from source')
  for (const [label, tags, mark] of [['Bold', ['B', 'STRONG'], 'strong'], ['Italic', ['I', 'EM'], 'em']]) {
    let original = ''
    const collect = (node, active) => {
      if (node.nodeType === 1 && node.tagName === 'TABLE') return
      const inside = active || (node.nodeType === 1 && tags.includes(node.tagName))
      if (node.nodeType === 3 && inside) original += node.textContent || ''
      for (const child of node.childNodes) collect(child, inside)
    }
    collect(document.body, false)
    const converted = body.flatMap(block => block._type === 'block' ? (block.children || []).filter(child => child.marks?.includes(mark)).map(child => child.text || '') : []).join('')
    if (cleanText(original) !== cleanText(converted)) warnings.push(`${label} formatting differs from source`)
  }
  return { warnings, body }
}
