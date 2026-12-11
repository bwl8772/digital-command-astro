# Sanity Studio

Standalone Studio for Digital Command marketing landing pages, posts, authors, categories, media metadata, and SEO. The core Astro routes can optionally render a reviewed and explicitly enabled Sanity marketing page; otherwise they use the saved WordPress snapshot. Original WordPress IDs and paths are stored for a repeatable import. Prepared replacements are local drafts and still require editorial and visual review.

## Setup

Use Node 24.22.1 (Volta pin).

```sh
npm install
```

If `.env` does not already exist, copy `.env.example` to `.env` and set `SANITY_STUDIO_PROJECT_ID` and `SANITY_STUDIO_DATASET`. Preserve existing project robot tokens. Run `npm run dev` and sign in with an account authorized to edit this project; the read-only robot token does not grant editorial access. Configure `http://localhost:3333` as a credentialed CORS origin if it is not already allowed.

`npm run typegen` writes types for the Astro app in `../web/src/sanity.types.ts`. Studio validates routable paths across marketing pages, posts, and category archives. Only marketing pages can use the supported snapshot-backed core paths, and an editor must explicitly enable the replacement before publishing. API imports bypass Studio validation, so the Astro build also rejects route collisions. Publishing changes requires a new static site build.

For imported posts, the rich-text input can prepare a draft from saved HTML. Review the complete draft before publication. When the only warnings concern inline text styling or a known historical forecast, an editor may acknowledge them and copy for manual review; styling is not retained automatically, and the forecast must be corrected. Other conversion warnings block this shortcut. The original HTML remains saved, and copying does not publish.

After a normal Sanity-backed frontend build, `npm run inventory:routes` uses the existing read-only Studio token to compare the published document paths with the local output and refresh [the route inventory](../docs/SANITY_ROUTES.md). It checks route presence and template type, not document revisions, deployment status, or visual fidelity.
