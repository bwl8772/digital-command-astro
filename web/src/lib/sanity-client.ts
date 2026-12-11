import { createClient, type SanityClient } from '@sanity/client'

let client: SanityClient | undefined

/** Configure only on first use, so export-only previews do not need Sanity credentials. */
export function getSanityClient(): SanityClient {
  if (client) return client
  const projectId = import.meta.env.PUBLIC_SANITY_PROJECT_ID
  if (!projectId) throw new Error('PUBLIC_SANITY_PROJECT_ID is required for Sanity-backed builds.')
  client = createClient({
    projectId,
    dataset: import.meta.env.PUBLIC_SANITY_DATASET || 'production',
    apiVersion: import.meta.env.PUBLIC_SANITY_API_VERSION || '2026-11-09',
    token: import.meta.env.SANITY_API_READ_TOKEN || undefined,
    useCdn: false,
  })
  return client
}
