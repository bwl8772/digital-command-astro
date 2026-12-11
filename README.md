# Digital Command website

This repository is the WordPress-to-Astro migration for [digitalcommand.co](https://digitalcommand.co/). WordPress stays the live site until the [migration plan](docs/MIGRATION_PLAN.md) gates pass and cutover is approved.

| Path | Role |
| --- | --- |
| `wordpress/` | WordPress backup and rollback files |
| `studio/` | Sanity Studio (marketing landing pages, posts, authors, categories, SEO) |
| `web/` | Astro site; owns core pages and renders routable Sanity content |
| `migration/inventory/` | URL, media, and integration inventories |

## Local setup

1. Use the **Digital Command Main** Sanity project (`qkuizxl3`) and its `production` dataset. Do not reuse the WinBench project.
2. Configure `studio/.env` and `web/.env` from the example files if needed. Set the same project ID and dataset in both, and keep the existing robot tokens private.
3. In [Sanity manage](https://www.sanity.io/manage), allow CORS origins `http://localhost:3333` (Studio) and `http://localhost:4321` (Astro), with credentials.
4. Install and run:

```sh
npm install --prefix studio
npm install --prefix web
npm run dev:studio
npm run dev
```

Studio is at `http://localhost:3333`. The Astro site is at `http://localhost:4321`. Put WordPress exports and hosting snapshots in `wordpress/`; keep `wp-config.php` and tokens out of git.

## Page ownership

- **Core website pages:** the homepage and every live header-navigation destination are committed as explicit Astro routes in `web/src/pages`.
- **Marketing landing pages:** authored as `marketingPage` documents in Sanity and rendered by Astro's catch-all route.
- **Editorial posts:** authored in Sanity and rendered through the same catch-all to preserve legacy WordPress URLs.

Astro's static routes take priority over its catch-all. The Sanity Studio also prevents marketing documents from using reserved core paths, and the web build fails on duplicate routable paths.

The `/blog` archive and the original paths of published marketing pages and posts are built from the configured Sanity dataset. Rebuild the static site after publishing changes in Studio. To preview the saved WordPress export without a Sanity connection, run `CONTENT_SOURCE=export npm run dev` or `CONTENT_SOURCE=export npm run build`; this preview does not include subsequent Sanity edits.

Category archives are populated from Sanity. Legacy tag and author archives preserve their URLs using historical associations from the WordPress export; see [route ownership](docs/ROUTE_OWNERSHIP.md) for the remaining editorial migration. Run `npm run audit:metadata` after a build to check generated content pages for titles, descriptions, canonicals and favicon links.

Referenced WordPress media and styles have a local mirror under `web/public/wp-content/` and `web/public/wp-includes/`. After building with Sanity, `node scripts/mirror-wordpress-assets.mjs` updates the mirror and [asset inventory](migration/inventory/wordpress-assets.json). Rebuild after updating the mirror. Review failed entries in that inventory before cutover; the mirror currently adds approximately 387 MB to the project and does not replace a complete WordPress media backup.

The build checks generated links and assets for references to the former WordPress hosts. If new Sanity content introduces an old WordPress asset, the audit fails after generating `web/dist`: run the mirror command, review any unavailable files, and rebuild. The separate Digital Command Academy at `learn.digitalcommand.co` is retained as a live course destination.

See [route ownership](docs/ROUTE_OWNERSHIP.md) for the WordPress IDs and complete classification. Core-page snapshots are an interim parity baseline: tracking scripts and live submissions are removed, and the build resolves their captured media and styles to the local mirror.

See [launch review](docs/LAUNCH_REVIEW.md) for verified coverage and outstanding cutover work.
