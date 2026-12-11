import { useState } from 'react'
import { set, useFormValue, type ArrayOfObjectsInputProps } from 'sanity'

type PreparedSection = { _type: 'heroSection' | 'contentSection' | 'featureSection' | 'faqSection' | 'latestPostsSection' | 'imageGallerySection' | 'copyTemplateSection'; _key: string; heading: string }
type PreparedPage = { _type: 'marketingPage'; _id: string; path: string; title: string; sections: PreparedSection[] }

/** An editor explicitly copies a locally reviewed candidate into a new draft. */
export function PreparedSectionsInput(props: ArrayOfObjectsInputProps) {
  const path = useFormValue(['path'])
  const legacyHtml = useFormValue(['legacyHtml'])
  const body = useFormValue(['body'])
  const noIndex = useFormValue(['seo', 'noIndex'])
  const [source, setSource] = useState('')
  const [candidate, setCandidate] = useState<PreparedPage | null>(null)
  const [error, setError] = useState('')
  const occupied = Boolean((Array.isArray(props.value) && props.value.length) || (Array.isArray(body) && body.length))
  const canImport = !props.readOnly && !occupied && noIndex === true && typeof path === 'string' && path.length > 0

  function check() {
    setCandidate(null)
    try {
      const value: unknown = JSON.parse(source)
      if (!value || typeof value !== 'object') throw new Error('Choose a prepared landing-page JSON document.')
      const page = value as Partial<PreparedPage>
      if (page._type !== 'marketingPage' || !page._id?.startsWith('drafts.') || page.path !== path || !page.title || !Array.isArray(page.sections) || !page.sections.length) throw new Error('The candidate must be a landing-page draft with the same path as this page and at least one section.')
      const keys = new Set<string>()
      for (const [index, section] of page.sections.entries()) {
        if (!section || !['heroSection', 'contentSection', 'featureSection', 'faqSection', 'latestPostsSection', 'imageGallerySection', 'copyTemplateSection'].includes(section._type) || (section._type === 'heroSection' && index !== 0) || typeof section._key !== 'string' || !section._key || keys.has(section._key) || typeof section.heading !== 'string' || !section.heading.trim()) throw new Error('Each section needs a supported type, a unique key, and a heading. A page hero must be first.')
        keys.add(section._key)
      }
      setError('')
      setCandidate(page as PreparedPage)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'The candidate could not be read.')
    }
  }

  function copy() {
    if (!canImport || !candidate || candidate.path !== path) return
    props.onChange(set(candidate.sections))
    setCandidate(null)
    setSource('')
  }

  return <>
    {!props.readOnly && !occupied && <div style={{ marginBottom: '1rem', padding: '1rem', border: '1px solid #c7bdcf', borderRadius: '.4rem' }}>
      <p>Copy sections from a prepared JSON draft. Set the page path and turn on “Hide from search engines” first. This copies sections only; set the title, SEO, and images separately.</p>
      {typeof legacyHtml === 'string' && legacyHtml.trim() && <p>The prepared sections will replace the imported HTML in the page preview. The original HTML remains saved for reference; review the draft before publishing.</p>}
      {!canImport && <p>Enter the page path and hide the page from search engines to enable this tool.</p>}
      <label htmlFor="prepared-page-json">Prepared landing-page JSON</label>
      <textarea id="prepared-page-json" value={source} onChange={event => { setSource(event.currentTarget.value); setCandidate(null); setError('') }} rows={5} disabled={!canImport} style={{ display: 'block', width: '100%', margin: '.5rem 0' }} />
      <button type="button" disabled={!canImport || !source.trim()} onClick={check}>Check prepared sections</button>
      {error && <p role="alert">{error}</p>}
      {candidate && <div role="status">
        <p>Candidate: {candidate.title}. Review the full content, image sources, links, and search settings before publishing.</p>
        <ul>{candidate.sections.map(section => <li key={section._key}>{section.heading}</li>)}</ul>
        <button type="button" disabled={!canImport || candidate.path !== path} onClick={copy}>Copy sections into draft</button>
      </div>}
    </div>}
    {props.renderDefault(props)}
  </>
}
