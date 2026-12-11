# Academy migration inventory

The public Academy at `learn.digitalcommand.co` is a separate learning platform. Its marketing pages are also in scope for the Astro and Sanity migration. Course delivery, enrollment, accounts, and payment flows must continue working while marketing pages are migrated; moving the Academy domain itself would affect those functions.

On 2026-12-10 its public sitemap listed the following pages. This is a discovery list, not proof that the pages have been migrated or that their content and interactions have been fully reviewed. The post sitemap was empty.

| Kind | Academy paths |
| --- | --- |
| Marketing and informational | `/`, `/about`, `/philosophy`, `/contact-us`, `/untangle`, `/fast`, `/shift`, `/ai-lead-book-launch`, `/design`, `/beginner-ai` |
| Catalog and platform | `/courses`, `/blog`, `/counters-test` |
| Policies | `/cookies`, `/privacy`, `/terms` |
| Courses | `/course/digital-world-fellowship`, `/course/leading-with-customer-centricity`, `/course/understanding-open-source`, `/course/understanding-cloud-computing`, `/course/fundamentals-of-data`, `/course/untangle`, `/course/basics-of-agile`, `/course/droneco`, `/course/mastering-digital-tools`, `/course/ai-career-navigator`, `/course/understanding-artificial-intelligence`, `/course/ai-prompt-engineering`, `/course/responsible-ai-in-the-workplace`, `/course/ai-for-human-resources`, `/course/prompting-with-clarity-master-the-cac-framework` |
| Programs | `/program/trial-subscription`, `/program/ai-command-starter-series` |

The main site already uses some Academy URLs, including `/shift`, `/course/untangle`, and `/courses`. Preserve working destinations until their replacements have been built and verified. Academy paths cannot automatically be copied to the main site's root: `/`, `/blog`, `/terms`, and potentially other paths already have different owners there. Decide and document the final URL for each migrated page, including any redirects on the Academy platform, before changing links or DNS.

For each marketing page, capture and review the actual content, assets, metadata, calls to action, and mobile layout; recreate it with editable Sanity content and shared Astro templates; and test its course or form destination. Do not infer that the indexed list includes unindexed or private campaign pages. Do not copy a course's purchase or sign-in controls into a static page without a working connection to the learning platform.

## Campaign interactions checked in Chrome

On 2026-12-10, the public `/shift` guide's download button led to `/shift-2`, a separate email-capture step absent from the sitemap. The form was not submitted. The `/untangle`, `/fast`, `/design`, and `/beginner-ai` pages each displayed an embedded email-capture form. The similarly named `/course/untangle` is a course destination, distinct from the free-guide form at `/untangle`. Preserve the appropriate destination for each call to action, and verify guide delivery and consent behavior with an authorized test before migrating those forms. The identity and delivery configuration of the form provider have not yet been verified.

## Guide drafts

[`shift-draft.json`](../migration/sanity/academy/shift-draft.json) is a local Sanity-shaped draft using the shared section types and the live `/shift-2` email step. It is not in Sanity or published. `/academy/shift` is a provisional main-site path, and the draft is marked noindex. Its artwork currently uses the Academy's public asset URL; upload it into Sanity when editing the final page. The source's rating and testimonials are deliberately left out pending verification, and the copy, layout, image rights, URL, and end-to-end form delivery still need review before the draft is published or links are switched.

[`beginner-ai-draft.json`](../migration/sanity/academy/beginner-ai-draft.json) and [`fast-draft.json`](../migration/sanity/academy/fast-draft.json) use the same approach. Their buttons lead to the existing Academy pages containing their respective email forms. Their paths are provisional, and they omit the source ratings and testimonials until verified. They also require editorial and visual review, artwork migration to Sanity, and form-delivery testing before publication.

[`untangle-draft.json`](../migration/sanity/academy/untangle-draft.json) and [`design-draft.json`](../migration/sanity/academy/design-draft.json) are structured drafts of the free-guide pages, each linked to its own existing email form. Their chapter descriptions and author sections are abbreviated, their source artwork has not been migrated, and ratings and testimonials are omitted pending verification. Restore and review approved source content and imagery before publishing. `/academy/untangle` is distinct from the Academy's `/course/untangle` course.

To review the draft in the actual Astro template from the repository root:

```sh
CONTENT_SOURCE=export ACADEMY_PREVIEW_FILE="$PWD/migration/sanity/academy/shift-draft.json" npm run build
npm run preview --prefix web
```

Open `/academy/shift` on the preview server address printed by Astro. This mode uses the saved WordPress export for the other pages, forces the Academy draft to noindex, and does not write to Sanity. A normal Sanity-backed build ignores `ACADEMY_PREVIEW_FILE`. Rebuild without the preview variables when finished to restore the ordinary generated output.

To review another draft, substitute its filename in the build command and open its provisional `/academy/` path. One Academy draft is included per preview build.

In the workspace Studio, an authorized editor can create a new marketing landing page, enter the draft's proposed path, enable **Search and social → Hide from search engines**, and paste the candidate JSON into **Page sections**. The check shows the section headings before the editor chooses **Copy sections into draft**. The control copies sections only; the editor must enter the title and SEO fields, replace remote artwork with an uploaded Sanity image, and review every section and form destination. It refuses to replace existing page content and does not publish. Studio sign-in and the account's normal write permissions are required; the project robot tokens are not changed.
