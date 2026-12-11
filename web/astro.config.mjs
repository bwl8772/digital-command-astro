// @ts-check
import sanity from '@sanity/astro'
import { defineConfig } from 'astro/config'
import { loadEnv } from 'vite'
import { readFileSync } from 'node:fs'

/** @type {{ redirects: Array<{ source: string, destination: string, statusCode: number }> }} */
const { redirects: railwayRedirects } = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8'))
const redirects = Object.fromEntries(railwayRedirects.filter(({ source }) => !source.endsWith('/')).map(({ source, destination }) => [source, destination]))

const {
  PUBLIC_SANITY_PROJECT_ID,
  PUBLIC_SANITY_DATASET,
  PUBLIC_SANITY_API_VERSION,
  SANITY_API_READ_TOKEN,
} = loadEnv(
  process.env.NODE_ENV ?? 'development',
  process.cwd(),
  '',
)

const projectId = PUBLIC_SANITY_PROJECT_ID
const dataset = PUBLIC_SANITY_DATASET || 'production'

export default defineConfig({
  site: 'https://digitalcommand.co',
  trailingSlash: 'ignore',
  experimental: {
    redirectPage: true,
  },
  redirects,
  integrations: projectId
    ? [
        sanity({
          projectId,
          dataset,
          token: SANITY_API_READ_TOKEN || undefined,
          apiVersion: PUBLIC_SANITY_API_VERSION || '2026-11-09',
          useCdn: false,
          injectTypes: true,
        }),
      ]
    : [],
})
