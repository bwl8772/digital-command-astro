import { parseFragment, type DefaultTreeAdapterTypes } from 'parse5'

type Node = DefaultTreeAdapterTypes.ChildNode | DefaultTreeAdapterTypes.DocumentFragment

/** Remove captured WordPress header markup without reserializing page content. */
export function stripSnapshotHeader(html: string): string {
  const fragment = parseFragment(html, { sourceCodeLocationInfo: true })
  const ranges: Array<{ start: number; end: number }> = []
  function visit(node: Node): void {
    if ('attrs' in node && node.attrs.some((attr) => attr.name === 'class' && attr.value.split(/\s+/).includes('elementor-location-header'))) {
      const loc = node.sourceCodeLocation
      if (!loc) throw new Error('Snapshot header has no source location')
      ranges.push({ start: loc.startOffset, end: loc.endOffset })
      return
    }
    if ('childNodes' in node) for (const child of node.childNodes) visit(child)
  }
  visit(fragment)
  if (ranges.length !== 1) throw new Error(`Expected one snapshot header; found ${ranges.length}`)
  const [{ start, end }] = ranges
  return html.slice(0, start) + html.slice(end)
}
