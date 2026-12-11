/** Repair known malformed links in the imported WordPress content at render time.
 * The source remains intact in Sanity so editors can review it separately.
 */
export function normalizeLegacyHtml(html: string) {
  return html
    .replace(/(<a\b[^>]*\bhref=)(["'])https?:\/\/command\s+academy\/?\2/gi, '$1$2/digital-academy$2')
    .replace(/(<a\b[^>]*\bhref=)(["'])#\2([^>]*>\s*Digital Command\s*<\/a>)/gi, '$1$2/$2$3')
}
