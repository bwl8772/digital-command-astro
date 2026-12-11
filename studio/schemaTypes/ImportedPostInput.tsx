import { useState } from 'react'
import { set, useFormValue, type ArrayOfObjectsInputProps } from 'sanity'
import type { convertLegacyPost } from '../lib/convert-legacy-post.mjs'

type Preview = ReturnType<typeof convertLegacyPost> & { source: string }
const manualReviewWarnings = new Set(['Historical jobs forecast requires editorial review', 'Inline text styling requires manual review'])

/** Editor-triggered draft preparation. Nothing is published by this control. */
export function ImportedPostInput(props: ArrayOfObjectsInputProps) {
  const legacyHtml = useFormValue(['legacyHtml'])
  const isMarketingPage = useFormValue(['_type']) === 'marketingPage'
  const sections = useFormValue(['sections'])
  const [preview, setPreview] = useState<Preview | null>(null)
  const [error, setError] = useState('')
  const [acceptedReview, setAcceptedReview] = useState(false)
  const hasBody = Array.isArray(props.value) && props.value.length > 0
  const hasSections = Array.isArray(sections) && sections.length > 0
  const canPrepare = typeof legacyHtml === 'string' && legacyHtml.trim() && !hasBody && !hasSections && !props.readOnly
  const canCopyForManualReview = !isMarketingPage && Boolean(preview?.warnings.length) && preview!.warnings.every(warning => manualReviewWarnings.has(warning))

  async function prepare() {
    if (!canPrepare || typeof legacyHtml !== 'string') return
    setError('')
    setAcceptedReview(false)
    try {
      const { convertLegacyPost: convert } = await import('../lib/convert-legacy-post.mjs')
      // Astro already supplies the page h1. Keep imported page headings as h2.
      const input = isMarketingPage ? legacyHtml.replace(/<(\/?)h1(?=[\s>])/gi, '<$1h2') : legacyHtml
      setPreview({ ...convert(input), source: legacyHtml })
    } catch {
      setPreview(null)
      setError('The content could not be prepared automatically. Review the imported HTML manually.')
    }
  }

  function copyToDraft() {
    if (!preview || (preview.warnings.length > 0 && (!canCopyForManualReview || !acceptedReview)) || preview.source !== legacyHtml || hasBody || hasSections || props.readOnly) return
    props.onChange(set(preview.body))
    setPreview(null)
  }

  return <>
    {canPrepare && <div style={{ marginBottom: '1rem', padding: '1rem', border: '1px solid #c7bdcf', borderRadius: '.4rem' }}>
      <p>{isMarketingPage ? 'Prepare imported page content for editing. This replaces the whole page with the shared rich-text layout when published; layout, controls, images, and links require careful review.' : 'Prepare the imported article for editing. Review formatting, images and links before publishing; the imported HTML remains available below.'}</p>
      <button type="button" onClick={prepare}>{isMarketingPage ? 'Check imported page' : 'Check imported article'}</button>
      {error && <p role="alert">{error}</p>}
      {preview && (preview.source !== legacyHtml ? <p role="status">The source changed. Check the article again.</p> : preview.warnings.length ? <div role="status">
        <p>Automatic conversion needs manual review:</p>
        <ul>{preview.warnings.map(warning => <li key={warning}>{warning}</li>)}</ul>
        {canCopyForManualReview && <>
          <p>{preview.warnings.includes('Inline text styling requires manual review') && 'Inline text styling will not be retained. '}{preview.warnings.includes('Historical jobs forecast requires editorial review') && 'Correct the historical forecast in the draft. '}The original HTML remains saved. Nothing is published by this action.</p>
          <label><input type="checkbox" checked={acceptedReview} onChange={event => setAcceptedReview(event.currentTarget.checked)} /> I will correct and review these issues before publishing.</label>
          <p><button type="button" disabled={!acceptedReview} onClick={copyToDraft}>Copy into draft for manual review</button></p>
        </>}
      </div> : <div role="status">
        <p>Automated content checks passed. Review the formatting, images, links, and page layout before publishing.</p>
        <button type="button" onClick={copyToDraft}>Copy into draft for review</button>
      </div>)}
    </div>}
    {props.renderDefault(props)}
  </>
}
