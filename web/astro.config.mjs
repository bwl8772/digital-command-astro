// @ts-check
import sanity from '@sanity/astro'
import { defineConfig } from 'astro/config'
import { loadEnv } from 'vite'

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
  redirects: {
    '/home-2': '/',
    '/one-digital-world': '/fellowship',
    '/webinars/charting-a-path-to-digital-dominance': '/webinars',
    '/webinars/ai-for-everyone': '/webinars',
    '/webinars/ai-unlocked': 'https://www.youtube.com/watch?v=xBpQQ_CWV8M',
    '/webinars/drive-impact-with-ai': 'https://www.youtube.com/watch?v=P8wb4tezysM',
    '/webinars/ai-lead-brian-lambert': 'https://www.youtube.com/watch?v=fuXNeolA974',
    '/rise-of-the-purple-collar-worker-the-best-of-both-worlds-in-a-digital-first-job-second-era':
      '/rise-of-the-purple-collar-worker',
    '/digital-command-pathways': '/digital-academy',
    '/ai-guide': '/digital-academy',
    '/he': '/consulting',
    '/shift': 'https://learn.digitalcommand.co/shift',
    '/untangle': 'https://learn.digitalcommand.co/course/untangle',
    '/post-1': '/strategic-planning-for-digital-transformation',
  },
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
