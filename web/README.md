# Astro site

Static Astro frontend for Digital Command. Astro owns the core website pages; it also renders published Sanity marketing pages and posts at their canonical `path`.

```sh
cp .env.example .env
npm install
npm run dev
```

Set `PUBLIC_SANITY_PROJECT_ID` and `PUBLIC_SANITY_DATASET` to the same values as Studio.

## Route ownership

- Core website pages are explicit files in `src/pages`. Static Astro routes take priority over the catch-all route.
- The live header-menu destinations are core Astro routes; `../../docs/ROUTE_OWNERSHIP.md` records the complete list and WordPress IDs.
- Marketing landing pages are `marketingPage` documents in Sanity and render through `src/pages/[...path].astro`.
- Blog posts remain editorial Sanity documents and use the same catch-all so legacy root-level WordPress post URLs can be preserved.
- Core route paths are rejected by the Sanity schema and filtered again during Astro builds. Add any new core route to `CORE_PAGE_PATHS` in `src/lib/sanity.ts` and to the Studio schema safeguard.

WordPress remains live until cutover. Visual parity work comes after the content inventory and first imported page/post.

The generated core snapshots in `src/content/core` are the current visual-parity baseline. Regenerate them from authorized captures with `npm run snapshot:core` at the repository root. The importer strips scripts, trackers, embeds, and form submission behavior; do not treat snapshot forms as production integrations.

## Railway staging

The frontend is a static Astro build. For a Railway Website, retain the repository root as the source directory: the build also reads the WordPress export and asset inventory outside `web/`. Install the web dependencies with `npm ci --prefix web`, build with `npm run build`, and use `web/dist` as the output directory. Set the Sanity project, dataset, API version, and read token as build environment variables where needed; do not commit tokens. Publish in Studio and rebuild to update the static site. See [Railway Websites](https://docs.railway.com/websites) for the current configuration options.

Before production cutover, verify the generated routes and redirects on the actual Railway staging service, including HTTP status codes and the custom 404 page. Static-host redirect handling can differ from Astro's local preview. Restore and test the contact, fellowship, and newsletter integrations, resolve the missing files in the asset inventory, and complete visual comparisons before switching traffic.
