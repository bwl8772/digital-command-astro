export function convertLegacyPost(html: string, parseHtml?: (value: string) => Document): {
  warnings: string[]
  body: Array<Record<string, unknown>>
}
