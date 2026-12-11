# Astro site

Static Astro frontend for Digital Command. Astro owns the core website pages; it also renders published Sanity marketing pages and posts at their canonical `path`.

```sh
npm install
npm run dev
```

If `.env` does not already exist, copy `.env.example` to `.env` and set `PUBLIC_SANITY_PROJECT_ID` and `PUBLIC_SANITY_DATASET` to the same values as Studio. Preserve any existing project robot token.

## Route ownership

- Core website pages are explicit files in `src/pages`. Static Astro routes take priority over the catch-all route.
- The live header-menu destinations are core Astro routes; `../../docs/ROUTE_OWNERSHIP.md` records the complete list and WordPress IDs.
- Marketing landing pages are `marketingPage` documents in Sanity and render through `src/pages/[...path].astro`.
- The frontend queries Sanity through `@sanity/client`; the separate Studio owns the editing interface. A Sanity-backed build requires `PUBLIC_SANITY_PROJECT_ID`, and uses the dataset, API version, and read token from the existing environment. Export-only previews do not need Sanity credentials.
- Blog posts remain editorial Sanity documents and use the same catch-all so legacy root-level WordPress post URLs can be preserved.
- Supported snapshot-backed paths can render an explicitly enabled, published Sanity marketing page; otherwise their snapshots remain the fallback. Other reserved core paths are rejected by Studio and filtered during Astro builds. Add new core paths to `CORE_PAGE_PATHS` in `src/lib/paths.ts` and the Studio schema safeguard.

The public domain is serving an Astro deployment; the repository can be ahead of that deployment. See `../../docs/LAUNCH_REVIEW.md` for observed production issues and remaining review.

The generated core snapshots in `src/content/core` are the current visual-parity baseline. Regenerate them from authorized captures with `npm run snapshot:core` at the repository root. The importer strips scripts, trackers, embeds, and form submission behavior; do not treat snapshot forms as production integrations.

## Railway staging

The frontend is a static Astro build. The production Railway service currently uses `/web` as its source directory. The Sanity-backed build includes compact archive and asset indexes in `src/content`, so it does not require the original export outside `web/`. Install with `npm ci`, run `npm run build` in `web/`, and use `dist` as the output directory. Set the Sanity project, dataset, API version, and read token as build environment variables where needed; do not commit tokens. Publish in Studio and rebuild to update the static site. See [Railway Websites](https://docs.railway.com/websites) for the current configuration options.

The build generates `dist/_redirects` from `vercel.json` for Railway Websites, with edge rules forced over Astro's static redirect fallback pages. It also checks the documented 25 MiB per-file and 1 GiB uncompressed release limits. Verify status codes, slash variants, and query strings on Railway staging: local Astro preview serves its own fallback pages and does not emulate Railway's edge rules.

Archive cards use lossless responsive WebP files generated from the local WordPress mirror before `npm run dev` and `npm run build`; originals remain the fallback. Generated files under `public/archive-responsive/` are ignored by Git and recreated during the build. After a normal Sanity-backed build changes which local images appear in archive cards, run `npm run images:archive:refresh` in `web/`, then rebuild and include the updated `src/content/archive-image-sources.json` and `archive-responsive-images.json` with the code. New or remote images not yet in the index use the original until the index is refreshed.

After updating the saved WordPress export or the mirrored asset manifest, regenerate those committed indexes from the repository root with `npm run migration:indexes`; the asset-mirroring script also refreshes them. The offline `CONTENT_SOURCE=export` preview still requires the full repository. Both builds check titles, descriptions, canonical URLs and favicons, and reject old WordPress links, missing referenced local WordPress assets, missing internal pages, and missing ordinary section anchors in generated HTML. Dynamic Elementor lightbox links are checked separately in browser review.

Before production cutover, verify the generated routes and redirects on the actual Railway staging service, including HTTP status codes and the custom 404 page. Static-host redirect handling can differ from Astro's local preview. Restore and test the contact, fellowship, and newsletter integrations, resolve the missing files in the asset inventory, and complete visual comparisons before switching traffic.

`vercel.json` defines Railway Website HTTP redirects for both slash forms; Astro reads the same destinations to create fallback redirect pages. The homepage alias is permanent, while the other rules remain temporary until their equivalence is reviewed. Verify the deployed HTTP status and `Location` headers on a staging service: the local static preview only exercises the fallback HTML, not Railway's edge routing.
