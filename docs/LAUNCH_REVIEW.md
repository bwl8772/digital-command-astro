# Launch review

This is a working record of the migration, not approval to deploy or change production traffic. On 2026-12-10, the public `digitalcommand.co` site was observed serving the Astro templates. The public contact and fellowship pages included the disconnected preview-form handler described below. The repository build does not necessarily match the version currently deployed.

## Verified locally

- The current public WordPress inventory has 35 published pages, 70 posts, 10 categories, 53 tags, and seven authors. Their paths have generated Astro routes, including a homepage redirect for `/home-2` and paginated archives.
- Published posts and marketing pages render from Sanity project `qkuizxl3`, dataset `production`. Category and author membership use Sanity references; imported posts retain historical tag associations until an editor explicitly replaces them with Sanity tags. Historical tag associations and author archive paths currently use the saved WordPress export.
- The Sanity-backed build checks metadata on every generated content page and rejects links or asset references to the former WordPress hosts. Referenced WordPress assets are mirrored locally; the separate Academy site at `learn.digitalcommand.co` remains an intentional external destination.
- A 390-pixel Chrome pass checked the 18 core pages, 16 marketing pages, and 70 posts for horizontal overflow, oversized inline icons, and visible broken images. It does not establish pixel-perfect visual parity or cover every interaction at every viewport.

## Production issues and remaining review

- On 2026-12-10, the live sitemap listed 128 routes versus 193 in the workspace build. The 65 omitted routes were tag and author archives; sampled `/author/barry_shields`, `/tag/2025`, and `/tag/ai/page/2` returned 404 in production. Verify the full deployed route set and deployment version.
- Railway's production service uses `/web` as its source root. The workspace now bundles archive and asset indexes inside `web/`; an isolated Sanity-backed web-root build generated 193 sitemap entries, including the sampled missing routes. This change is not verified on the deployed service.
- The standalone web build now runs the old-WordPress link audit itself. The Railway CLI ignore file no longer excludes the mirrored uploads; review the approximately 387 MB asset mirror before a CLI deployment.
- A read-only check of those 128 live sitemap pages found no references to the retired Cloudways host in the scanned HTML attributes. All 339 distinct primary WordPress-era images and stylesheets sampled from those attributes returned successful HEAD responses. This does not cover every `srcset`, CSS asset, or interaction.
- Restore and test the actual contact, fellowship, and newsletter delivery integrations. The 20 forms in the captured pages are disabled preview forms; they do not submit leads.
- Convert and review imported article and landing-page HTML as structured Sanity content before relying on the rich-text editor for existing pages. Adding any rich text replaces the displayed imported HTML; it does not automatically migrate that content. The original HTML remains in Sanity as a read-only reference.
- Generate conversion candidates from current Sanity content, not solely the saved export: a read-only comparison on 2026-12-10 found two published articles with changed link destinations. Check for newer revisions and drafts before any migration; the local preview records published source revisions but does not publish changes.
- Supply and verify the missing destinations for the AI Readiness assessment, AI Starter Guide, and other imported placeholder calls to action. Their original WordPress `#` links are rendered as non-links rather than sent to the old site.
- Verify webinar card destinations: the workspace now points the AI Unlocked, Drive Impact with AI, and AI Lead book-launch routes to matching recordings on the public Digital Transformed channel. These changes have not been verified on the deployed site. The historical AI is for Everyone URL still redirects back to `/webinars` until its specific replay can be confirmed.
- Review the `/switch` page's demo testimonials and replace them with approved content. The known lorem-ipsum/John Doe block is omitted from the Astro output while the source remains in Sanity.
- Review the 387 MB local asset mirror and its [manifest](../migration/inventory/wordpress-assets.json). It covers assets referenced by the generated site, not the entire WordPress media library or a complete rollback backup.
- Compare desktop, tablet, and mobile pages against approved references, test videos, menus, redirects, and forms, and verify analytics and consent behavior. Core pages still render WordPress snapshots through a shared Astro wrapper; the content has not yet been fully rebuilt as structured, reusable Astro sections.
- Test the actual Railway staging service, including redirect status codes, 404 behavior, asset delivery, and Sanity rebuilds, before changing DNS or production traffic.
