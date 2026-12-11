/** Repair known malformed links in the imported WordPress content at render time.
 * The source remains intact in Sanity so editors can review it separately.
 */
export function normalizeLegacyHtml(html: string) {
  return html
    // Elementor's export leaves a nonfunctional two-item breadcrumb fragment.
    .replace(/^\s*<ul>\s*<li>\s*Home\s*<\/li>\s*<li>\s*<svg\b[^>]*>[\s\S]*?<\/svg>\s*<\/li>\s*<\/ul>/i, '')
    .replace(/(<a\b[^>]*\bhref=)(["'])https?:\/\/command\s+academy\/?\2/gi, '$1$2/digital-academy$2')
    .replace(/(<a\b[^>]*\bhref=)(["'])#\2([^>]*>\s*Digital Command\s*<\/a>)/gi, '$1$2/$2$3')
    .replace(/(<a\b[^>]*\bhref=)(["'])https?:\/\/(?:www\.)?digitalcommand\.co\/untangle\/?\2([^>]*>\s*The Ai Lead\s*<\/a>)/gi, '$1$2https://drbrianlambert.com/ai-lead/$2$3')
    // The shared page hero supplies the document's h1.
    .replace(/<(\/?)h1(?=[\s>])/gi, '<$1h2')
}

/** Remove the known unedited demo testimonials from the imported Switch page.
 * Keep the section if an editor replaces the placeholder content in Sanity. */
export function removeSwitchDemoTestimonials(html: string) {
  return html.replace(
    /<h2[^>]*>\s*Your Journey Is Just Beginning\.\s*<\/h2>[\s\S]*?(?=<h2[^>]*>\s*Switch with Confidence Today!)/i,
    (section) => /lorem ipsum/i.test(section) && /John DoeCEO/i.test(section) ? '' : section,
  )
}
