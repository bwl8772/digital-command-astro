// @ts-check
import { defineConfig } from 'astro/config'
import { readFileSync } from 'node:fs'

/** @type {{ redirects: Array<{ source: string, destination: string, statusCode: number }> }} */
const { redirects: railwayRedirects } = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8'))
const redirects = Object.fromEntries(railwayRedirects.filter(({ source }) => !source.endsWith('/')).map(({ source, destination }) => [source, destination]))

export default defineConfig({
  site: 'https://digitalcommand.co',
  trailingSlash: 'ignore',
  experimental: {
    redirectPage: true,
  },
  redirects,
})
