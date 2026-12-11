import { contentLink } from './content-link'

/** Repair known malformed links in the imported WordPress content at render time.
 * The source remains intact in Sanity so editors can review it separately.
 */
const calendarFrame = (id: string) =>
  `<iframe title="Digital Command calendar" src="https://embed.styledcalendar.com/#${id}" style="width:100%;min-height:720px;border:0" loading="lazy"></iframe>`

const optionalSite = String.raw`(?:https?:\/\/(?:www\.)?digitalcommand\.co)?`

/** Update known retired destinations without modifying the saved source. */
export function normalizeKnownExternalLinks(html: string) {
  return html.replace(/(<a\b[^>]*\bhref=)(["'])(https?:\/\/(?:www\.)?(?:(?:digital\.learnworlds\.com|theaileadbook\.com|aileadpodcast\.com|digitalflight\.pro)\/?|whitehouse\.gov\/wp-content\/uploads\/2024\/03\/ERP-2024-CHAPTER-7\.pdf|drbrianlambert\.com\/business-elasticity-through-data-driven-strategies-and-ai\/?))(\2)/gi,
    (original, prefix: string, quote: string, href: string) => {
      const target = contentLink(href)
      return target ? `${prefix}${quote}${target}${quote}` : original
    })
    .replace(/<a\b[^>]*\bhref=(["'])https?:\/\/(?:www\.)?drbrianlambert\.com\/ai-age-shifting-minds-work-and-strategy\/?\1[^>]*>([\s\S]*?)<\/a>/gi, '<span>$2</span>')
}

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

function formatElementorCount(value: number, delimiter: string) {
  const rounded = Math.round(value).toString()
  if (!delimiter) return rounded
  return rounded.replace(/\B(?=(\d{3})+(?!\d))/g, delimiter)
}

/** Elementor fills progress bars and counters from its frontend runtime.
 * The captured markup often still has the pre-animation state. */
export function primeElementorMotion(html: string) {
  return html
    .replace(
      /<div class="elementor-progress-bar" data-max="([0-9]+(?:\.[0-9]+)?)"(?![^>]*\bstyle=)/g,
      '<div class="elementor-progress-bar" data-max="$1" style="width: $1%;"',
    )
    .replace(/<span class="elementor-counter-number"([^>]*)>([^<]*)<\/span>/g, (match, attrs: string, text: string) => {
      const to = attrs.match(/\bdata-to-value="([0-9]+(?:\.[0-9]+)?)"/)
      if (!to) return match
      const delimiter = attrs.match(/\bdata-delimiter="([^"]*)"/)?.[1] ?? ''
      const formatted = formatElementorCount(Number(to[1]), delimiter)
      return text.trim() === formatted ? match : `<span class="elementor-counter-number"${attrs}>${formatted}</span>`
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
  let cleaned = path === '/lead' ? removeLeadDemoTestimonials(html) : html
  if (path === '/climb') cleaned = cleaned.replace(/<a\b[^>]*\bhref=(["'])https?:\/\/(?:www\.)?purplecollar\.pro\/?\1[^>]*>\s*Join a Digital Expert Community\s*<\/a>/i, '<a href="/expert-network">Explore the Expert Network</a>')
  if (path === '/getting-started-with-ai') cleaned = cleaned.replace(/<p>\s*Break down the process for accessibility and action:\s*<\/p>/gi, '')
  if (path === '/live') cleaned = cleaned
    // Elementor's absolute positioning loses its containing box on export.
    .replace(/<iframe\b[^>]*\bsrc=(["'])(https:\/\/player\.restream\.io\/[^"']+)\1[^>]*>\s*<\/iframe>/gi, (_match, quote: string, src: string) => `<iframe title="The AI Lead live broadcast" src=${quote}${src}${quote} loading="lazy" allow="autoplay; fullscreen" allowfullscreen></iframe>`)
    .replace(/\[automatic_youtube_gallery\s+playlist=["']([a-zA-Z0-9_-]+)["']\s*\]/gi, (_match, id: string) => `<p><a href="https://www.youtube.com/playlist?list=${id}">Watch previous shows on YouTube</a></p>`)
  if (path === '/expense') cleaned = cleaned.replace(
    /<!--\s*Add this where you want the text and copy button to appear\s*-->\s*([\s\S]*?)<button\s+id=["']copyButton["'][^>]*>\s*Copy Text\s*<\/button>\s*<style>[\s\S]*?<\/style>/i,
    (_match, template: string) => `<div class="dc-copy-template" tabindex="0" aria-label="Email template">${template.trim()}</div><button class="dc-copy-button" type="button">Copy email template</button><p class="dc-copy-status" role="status" aria-live="polite"></p>`,
  )
  // Elementor accordion controls lost their behavior during import. Their
  // accompanying text is already visible, so render the labels as headings.
  if (path === '/ai-readiness') cleaned = cleaned.replace(/<a\s+role=["']button["']\s*>\s*Why It Matters\s*<\/a>/i, '<h2>Why It Matters</h2>')
  if (path === '/capabilities') cleaned = cleaned
    .replace(/(?:<svg\b[^>]*>[\s\S]*?<\/svg>\s*){2}<a\s+tabindex=["']0["']\s*>([^<]+)<\/a>/gi, '<h3>$1</h3>')
    .replace(/<a\s+tabindex=["']0["']\s*>([^<]+)<\/a>/gi, '<h3>$1</h3>')
  return normalizeKnownExternalLinks(repairLegacyEmbeds(cleaned))
    // Remove a known authoring instruction that was published as page copy.
    .replace(/<p>\s*Visually and verbally highlight these five zones with impact-driven one-liners:\s*<\/p>/gi, '')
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
      if (path === '/ai-readiness' && ['Take the AI Readiness Assessment Now', 'Get your AI Maturity Score and Roadmap'].includes(label)) {
        return '<a href="/contact">Ask about the AI Readiness Assessment</a>'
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
      if (path === '/lead' && /(?:theaileadbook\.com|drbrianlambert\.com\/ai-lead)/i.test(href)) label = 'Visit The AI Lead book website'
      if (path === '/fieldguide' && /AI-Lead-playbook\.pdf/i.test(href)) label = 'Download the AI Lead Field Guide PDF'
      if (path === '/fieldguide' && /youtube\.com\/live\//i.test(href)) label = 'Watch the AI Lead video'
      return label ? `<a${attributes} aria-label="${label}">${contents}</a>` : original
    })
}

/** Keep real testimonials if an editor replaces the imported demo content. */
export function removeLeadDemoTestimonials(html: string) {
  return html.replace(
    /<p>\s*Testimonials\s*<\/p>\s*<h3>\s*Leadership in Action\s*<\/h3>[\s\S]*?(?=<h3>\s*Lead the Change Starting Today\.\s*<\/h3>)/i,
    section => /Bopsum dolor sit amet/i.test(section) && /John Doe/i.test(section) && /Jess Doe/i.test(section) && /Josh Doe/i.test(section) ? '' : section,
  )
}

/** Remove the known unedited demo testimonials from the imported Switch page.
 * Keep the section if an editor replaces the placeholder content in Sanity. */
export function removeSwitchDemoTestimonials(html: string) {
  return html.replace(
    /<h2[^>]*>\s*Your Journey Is Just Beginning\.\s*<\/h2>[\s\S]*?(?=<h2[^>]*>\s*Switch with Confidence Today!)/i,
    (section) => /lorem ipsum/i.test(section) && /John DoeCEO/i.test(section) ? '' : section,
  )
}
