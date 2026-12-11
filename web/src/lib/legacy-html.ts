/** Repair known malformed links in the imported WordPress content at render time.
 * The source remains intact in Sanity so editors can review it separately.
 */
const calendarFrame = (id: string) =>
  `<iframe title="Digital Command calendar" src="https://embed.styledcalendar.com/#${id}" style="width:100%;min-height:720px;border:0" loading="lazy"></iframe>`

const optionalSite = String.raw`(?:https?:\/\/(?:www\.)?digitalcommand\.co)?`

/** Keep labels associated with their own form when snapshots reuse field IDs. */
export function uniqueSnapshotFormFields(html: string) {
  let formIndex = 0
  return html.replace(/<form\b[\s\S]*?<\/form\s*>/gi, (form) => {
    const prefix = `dc-form-${++formIndex}-`
    const ids = new Set([...form.matchAll(/\sid=(['"])(form-field-[^'"]+)\1/gi)].map(match => match[2]))
    return form.replace(/(\s)(id|for|aria-describedby|aria-labelledby)=(['"])([^'"]*)\3/gi, (_original, space: string, attribute: string, quote: string, value: string) => {
      const rewritten = value.split(/\s+/).map(part => ids.has(part) ? `${prefix}${part}` : part).join(' ')
      return `${space}${attribute}=${quote}${rewritten}${quote}`
    })
  })
}

/** Do not invite visitors to enter information into disconnected snapshot forms. */
export function markDisconnectedSnapshotForms(html: string) {
  return html.replace(/<form\b(?=[^>]*\bdata-static-form=['"]true['"])[\s\S]*?<\/form\s*>/gi, (form) => {
    const isContact = /\bid=['"]contact_us['"]/i.test(form)
    const isFooter = /\bname=['"]Footer Form['"]/i.test(form)
    const notice = isContact ? '' : isFooter
      ? '<p class="dc-form-unavailable">Newsletter signup is temporarily unavailable.</p>'
      : '<p class="dc-form-unavailable">This form is temporarily unavailable. Please <a href="/contact">contact us</a> instead.</p>'
    return form
      .replace(/(<form\b[^>]*>)/i, `$1${notice}`)
      .replace(/<(input|textarea|select|button)\b[^>]*>/gi, (tag) => /\sdisabled(?:\s|=|>)/i.test(tag) ? tag : tag.replace(/\s*\/?\s*>$/, ' disabled>'))
  })
}

/** Name icon-only video triggers in the captured Elementor markup. */
export function labelSnapshotVideoLinks(html: string) {
  return html
    .replace(/<a\b(?=[^>]*\bclass=['"][^'"]*\belementor-icon\b)(?=[^>]*\bhref=['"][^'"]*elementor-action)[^>]*>/gi, (tag) =>
      /\saria-label\s*=/i.test(tag) ? tag : tag.replace(/>$/, ' aria-label="Play video">'),
    )
    // The webinar card has a named link as well as an empty decorative overlay link.
    .replace(/(<div\b[^>]*class=['"][^'"]*\beael-entry-overlay\b[^'"]*['"][^>]*>\s*<i\b[^>]*><\/i>\s*<a\b)([^>]*)(>\s*<\/a>)/gi, (_match, start: string, attributes: string, end: string) =>
      /\saria-hidden\s*=/i.test(attributes) ? `${start}${attributes}${end}` : `${start}${attributes} aria-hidden="true" tabindex="-1"${end}`,
    )
}

export function repairLegacyEmbeds(html: string) {
  return html
    .replace(/\[styled-calendar\s+calendar-id="([A-Za-z0-9]+)"\]/g, (_match, id: string) => calendarFrame(id))
    .replace(/<div\b(?=[^>]*\bdata-src="https:\/\/embed\.styledcalendar\.com\/#([A-Za-z0-9]+)")(?=[^>]*\bsrc="cid:)[^>]*>\s*<\/div>/gi, (_match, id: string) => calendarFrame(id))
}

export function normalizeLegacyHtml(html: string, path = '') {
  return repairLegacyEmbeds(html)
    // Elementor's export leaves a nonfunctional two-item breadcrumb fragment.
    .replace(/^\s*<ul>\s*<li>\s*Home\s*<\/li>\s*<li>\s*<svg\b[^>]*>[\s\S]*?<\/svg>\s*<\/li>\s*<\/ul>/i, '')
    .replace(/(<a\b[^>]*\bhref=)(["'])https?:\/\/command\s+academy\/?\2/gi, '$1$2/digital-academy$2')
    .replace(/(<a\b[^>]*\bhref=)(["'])#\2([^>]*>\s*Digital Command\s*<\/a>)/gi, '$1$2/$2$3')
    .replace(/(<a\b[^>]*\bhref=)(["'])https?:\/\/(?:www\.)?digitalcommand\.co\/untangle\/?\2([^>]*>\s*The Ai Lead\s*<\/a>)/gi, '$1$2https://drbrianlambert.com/ai-lead/$2$3')
    .replace(new RegExp(`(<a\\b[^>]*\\bhref=)(["'])${optionalSite}/ai-guide/?\\2`, 'gi'), '$1$2/digital-academy$2')
    .replace(new RegExp(`(<a\\b[^>]*\\bhref=)(["'])${optionalSite}/he/?\\2`, 'gi'), '$1$2/consulting$2')
    .replace(new RegExp(`(<a\\b[^>]*\\bhref=)(["'])${optionalSite}/shift/?\\2`, 'gi'), '$1$2https://learn.digitalcommand.co/shift$2')
    .replace(new RegExp(`(<a\\b[^>]*\\bhref=)(["'])${optionalSite}/untangle/?\\2`, 'gi'), '$1$2https://learn.digitalcommand.co/course/untangle$2')
    .replace(/<a\b([^>]*?)\bhref=(["'])#\2([^>]*)>([\s\S]*?)<\/a>/gi, (_match, before: string, quote: string, after: string, contents: string) => {
      const label = contents.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
      if (path === '/switch' && ['Start My Pathway to Purple-Collar Success', 'Enroll in Your First Course'].includes(label)) {
        return `<a${before}href=${quote}https://learn.digitalcommand.co/courses${quote}${after}>${contents}</a>`
      }
      // Preserve the original copy but do not present a destinationless link.
      return `<span>${contents}</span>`
    })
    // The shared page hero supplies the document's h1.
    .replace(/<(\/?)h1(?=[\s>])/gi, '<$1h2')
    // The original export contains two whitespace-only links with no purpose.
    .replace(/<a\b[^>]*>\s*<\/a>/gi, '')
    .replace(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi, (original, attributes: string, contents: string) => {
      if (/\saria-label\s*=/i.test(attributes) || contents.replace(/<[^>]*>/g, '').trim()) return original
      const href = attributes.match(/\bhref=(['"])(.*?)\1/i)?.[2] || ''
      let label = ''
      if (['/climb', '/speed-layer'].includes(path) && /drbrianlambert\.com\/ai-lead/i.test(href)) label = 'Explore The AI Lead'
      if (path === '/lead' && /theaileadbook\.com/i.test(href)) label = 'Visit The AI Lead book website'
      if (path === '/fieldguide' && /AI-Lead-playbook\.pdf/i.test(href)) label = 'Download the AI Lead Field Guide PDF'
      if (path === '/fieldguide' && /youtube\.com\/live\//i.test(href)) label = 'Watch the AI Lead video'
      return label ? `<a${attributes} aria-label="${label}">${contents}</a>` : original
    })
}

/** Remove the known unedited demo testimonials from the imported Switch page.
 * Keep the section if an editor replaces the placeholder content in Sanity. */
export function removeSwitchDemoTestimonials(html: string) {
  return html.replace(
    /<h2[^>]*>\s*Your Journey Is Just Beginning\.\s*<\/h2>[\s\S]*?(?=<h2[^>]*>\s*Switch with Confidence Today!)/i,
    (section) => /lorem ipsum/i.test(section) && /John DoeCEO/i.test(section) ? '' : section,
  )
}
