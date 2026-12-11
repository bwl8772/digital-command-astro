import { useState } from 'react'
import { set, useFormValue, type ArrayOfObjectsInputProps } from 'sanity'
import type { convertLegacyPost } from '../lib/convert-legacy-post.mjs'

type Preview = ReturnType<typeof convertLegacyPost> & { source: string }

/** Editor-triggered draft preparation. Nothing is published by this control. */
export function ImportedPostInput(props: ArrayOfObjectsInputProps) {
  const legacyHtml = useFormValue(['legacyHtml'])
  const [preview, setPreview] = useState<Preview | null>(null)
  const [error, setError] = useState('')
  const hasBody = Array.isArray(props.value) && props.value.length > 0
  const canPrepare = typeof legacyHtml === 'string' && legacyHtml.trim() && !hasBody && !props.readOnly

  async function prepare() {
    if (!canPrepare || typeof legacyHtml !== 'string') return
    setError('')
    try {
      const { convertLegacyPost: convert } = await import('../lib/convert-legacy-post.mjs')
      setPreview({ ...convert(legacyHtml), source: legacyHtml })
    } catch {
      setPreview(null)
      setError('The article could not be prepared automatically. Review the imported HTML manually.')
    }
  }

  function copyToDraft() {
    if (!preview || preview.warnings.length || preview.source !== legacyHtml || hasBody || props.readOnly) return
    props.onChange(set(preview.body))
    setPreview(null)
  }

  return <>
    {canPrepare && <div style={{ marginBottom: '1rem', padding: '1rem', border: '1px solid #c7bdcf', borderRadius: '.4rem' }}>
      <p>Prepare the imported article for editing. Review formatting, images and links before publishing; the imported HTML remains available below.</p>
      <button type="button" onClick={prepare}>Check imported article</button>
      {error && <p role="alert">{error}</p>}
      {preview && (preview.source !== legacyHtml ? <p role="status">The source changed. Check the article again.</p> : preview.warnings.length ? <div role="status">
        <p>Automatic conversion needs manual review:</p>
        <ul>{preview.warnings.map(warning => <li key={warning}>{warning}</li>)}</ul>
      </div> : <div role="status">
        <p>Text, link destinations and image sources passed the automated check. Visual and editorial review is still required.</p>
        <button type="button" onClick={copyToDraft}>Copy into draft for review</button>
      </div>)}
    </div>}
    {props.renderDefault(props)}
  </>
}
