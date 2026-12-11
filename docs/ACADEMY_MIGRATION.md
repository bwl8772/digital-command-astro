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

On 2026-12-11, a link inventory of the public homepage and nine listed marketing pages also found `/home` and `/dailynews`. `/home` displayed the same headings as the homepage; `/dailynews` redirected an unauthenticated request to the homepage with a sign-in message. These observations do not establish the contents of authenticated pages or unlinked campaigns.

For each marketing page, capture and review the actual content, assets, metadata, calls to action, and mobile layout; recreate it with editable Sanity content and shared Astro templates; and test its course or form destination. Do not infer that the indexed list includes unindexed or private campaign pages. Do not copy a course's purchase or sign-in controls into a static page without a working connection to the learning platform.

## Campaign interactions checked in Chrome

On 2026-12-10, the public `/shift` guide's download button led to `/shift-2`, a separate email-capture step absent from the sitemap. The form was not submitted. The `/untangle`, `/fast`, `/design`, and `/beginner-ai` pages each displayed an embedded email-capture form. The similarly named `/course/untangle` is a course destination, distinct from the free-guide form at `/untangle`. Preserve the appropriate destination for each call to action, and verify guide delivery and consent behavior with an authorized test before migrating those forms. The identity and delivery configuration of the form provider have not yet been verified.

On 2026-12-11, a direct GET to `/shift-2` redirected back to `/shift`. The `/shift` landing page itself responds successfully and uses a JavaScript button; a direct request alone does not establish what happens when a visitor clicks that button with the expected session state. The separate [Mailchimp guide page](https://mailchi.mp/digitalcommand/master-the-digital-shift), already linked from the source site, identifies the same guide and includes a signup widget. The local Shift candidate now points there to avoid relying on the direct `/shift-2` URL. Its form was not submitted; verify delivery, consent, and the final destination before publication.

The Mailchimp widget's public configuration endpoint returned HTTP 200 on the same date. This confirms that its configuration is reachable, not that the widget renders in every browser or that signup and guide delivery work.

## Guide drafts

The Academy's cookie, privacy, and terms pages contain separate platform-specific policy text. Local noindex candidates are available at [`cookies-draft.json`](../migration/sanity/academy/cookies-draft.json), [`privacy-draft.json`](../migration/sanity/academy/privacy-draft.json), and [`terms-draft.json`](../migration/sanity/academy/terms-draft.json), with provisional `/academy/cookies`, `/academy/privacy`, and `/academy/terms` paths. Their body text was converted from the public Academy pages on 2026-12-11 and compared without whitespace; all source text matched, and the cookie policy's 15 tables were retained. The cookie policy links point to the working live Academy policies, and the privacy policy's empty mail link was repaired to the address shown in its text. Studio schema validation and a noindex local preview passed. These are historical source copies, not verified policies for the new site: review their accuracy, jurisdiction, actual cookies and data practices, and applicability to the learning platform before publishing. They have not been added to Sanity, and no Academy policy links have been changed.

Ten images referenced by the prepared Academy drafts are mirrored under `web/public/academy-assets`. The shared figure renderer maps their exact source URLs to those local files; other URLs are unaffected. The combined preview build rendered the mirrored local images without their mapped remote URLs. This does not establish image rights, visual fidelity, or publication readiness; editors can replace them with Sanity assets during review.

The Shift, Fast, Beginner AI, Untangle, and Design candidates now use the shared illustrated hero with their source headlines, locally mirrored covers, and existing signup destinations. The combined preview verified each hero and noindex metadata. Browser layout, image rights, and end-to-end guide delivery still require review.

The three largest guide covers have responsive lossless WebP versions at 640 pixels and original width; their PNG originals remain as fallbacks. A pixel comparison confirmed the full-width versions preserve visible source pixels. Regenerate these files and their manifest with `npm run images:academy --prefix web` after changing the source covers. Actual browser selection and appearance still need review.

That command also records intrinsic dimensions for the ten mirrored Academy images. Their preview markup includes width and height so browsers can reserve the image's aspect ratio before it loads; layout shift has not yet been measured in a browser.

The Academy home, About, learning approach, and contact candidates also use the shared hero with their source headlines and existing course or contact links. Their preview pages remain noindex. The proposed paths, page content, mobile layouts, and live form and enrollment flows still require review before links are switched.

A source-heading comparison restored the Academy home course heading, learning-approach context, and benefit and call-to-action copy in the Fast, Beginner AI, Design, and Untangle candidates. Their combined preview and Studio schema checks passed. The source's guide page-count claims and testimonials remain unverified; the signup and delivery flows have not been tested.

[`home-draft.json`](../migration/sanity/academy/home-draft.json) is a local noindex candidate for the Academy homepage, with its learning paths and course destination. The proposed `/academy` path is provisional; sign-up and enrollment stay on the Academy platform. The source's assessment button points to `https://digitalcommand.co/vector/`, which returned HTTP 404 on 2026-12-11. The workspace now provides a noindex `/vector` fallback that explains the assessment is unavailable and links to Academy courses; it is not the assessment and is not yet deployed. The candidate does not claim the assessment is available; recover and test the actual assessment before restoring the action. The source image is mirrored in the Astro project and needs rights review and upload to Sanity, and the complete layout and copy need review.

[`about-draft.json`](../migration/sanity/academy/about-draft.json) is a local noindex candidate for the Academy's separate About page, with the source team and guiding values. Its proposed `/academy/about` path is provisional. The three source portraits are mirrored in the Astro project; they need rights review and upload to Sanity. Confirm team details and review the layout before publication. The source's 2024 promotion is omitted until its current validity is confirmed; course enrollment remains on the Academy.

[`philosophy-draft.json`](../migration/sanity/academy/philosophy-draft.json) is a local noindex candidate for the Academy's learning-approach page. It retains the course destination and core learning descriptions, with brief explanatory copy added for the three source headings. The source contains placeholder labels and an unverified testimonial, which are omitted. The source community image is mirrored for the preview. The proposed `/academy/philosophy` path, copy, image rights, and layout need review before publication; other source template artwork has not been migrated.

A read-only source capture on 2026-12-11 found that `/ai-lead-book-launch` displayed a 2023 soft-skills webinar template with placeholder speakers and testimonials rather than an AI Lead launch page. `/contact-us` also included generic affiliate-program and help-center copy alongside its contact form. These pages need authoritative content and form-delivery review before they can be faithfully migrated; do not treat the template content as an approved campaign or support promise.

[`ai-lead-book-launch-draft.json`](../migration/sanity/academy/ai-lead-book-launch-draft.json) is a local noindex proposed replacement at `/academy/ai-lead-book-launch`. It embeds the verified AI Lead book-launch recording and links to the author's book page. It does not recreate the unrelated source template or establish the intended original campaign content. Its local preview and Studio schema validation passed; confirm the final URL, campaign content, playback, and responsive appearance before publication or changing Academy links.

[`contact-us-draft.json`](../migration/sanity/academy/contact-us-draft.json) is a local noindex candidate with the source contact heading and introduction. Its button opens the existing Academy contact form; it does not reproduce the form or establish that submissions are delivered. The proposed `/academy/contact-us` path is provisional. Verify the form's delivery, the destination and complete page content before publication or changing Academy links.

[`shift-draft.json`](../migration/sanity/academy/shift-draft.json) is a local Sanity-shaped draft using the shared section types and the Mailchimp guide page described above. It is not in Sanity or published. `/academy/shift` is a provisional main-site path, and the draft is marked noindex. Its source artwork is mirrored in the Astro project for local rendering; upload it into Sanity when editing the final page. The source's rating and testimonials are deliberately left out pending verification, and the copy, layout, image rights, URL, and end-to-end form delivery still need review before the draft is published or links are switched.

[`beginner-ai-draft.json`](../migration/sanity/academy/beginner-ai-draft.json) and [`fast-draft.json`](../migration/sanity/academy/fast-draft.json) use the same approach. Their buttons lead to the existing Academy pages containing their respective email forms. Their paths are provisional, and they omit the source ratings and testimonials until verified. They also require editorial and visual review, artwork migration to Sanity, and form-delivery testing before publication.

[`untangle-draft.json`](../migration/sanity/academy/untangle-draft.json) and [`design-draft.json`](../migration/sanity/academy/design-draft.json) are structured drafts of the free-guide pages, each linked to its own existing email form. Both include chapter descriptions, author biographies, and references to the source guide artwork. The source Design page ends Brian's biography with an incomplete sentence; that sentence is omitted from the draft and needs editorial completion. The biographies' claims and artwork need editorial and rights review, and the images must be uploaded to Sanity. Ratings and testimonials are omitted pending verification. Review the complete content and form delivery before publishing. `/academy/untangle` is distinct from the Academy's `/course/untangle` course.

To review the draft in the actual Astro template from the repository root:

```sh
CONTENT_SOURCE=export ACADEMY_PREVIEW_FILE="$PWD/migration/sanity/academy/shift-draft.json" npm run build
npm run preview --prefix web
```

Open `/academy/shift` on the preview server address printed by Astro. This mode uses the saved WordPress export for the other pages, forces the Academy draft to noindex, and does not write to Sanity. A normal Sanity-backed build ignores `ACADEMY_PREVIEW_FILE`. Rebuild without the preview variables when finished to restore the ordinary generated output.

To review another draft, substitute its filename in the build command and open its provisional `/academy/` path. To review all prepared core and Academy candidates together instead, run:

```sh
CONTENT_SOURCE=export CORE_PAGE_PREVIEW_DIR="$PWD/migration/sanity/core" ACADEMY_PREVIEW_DIR="$PWD/migration/sanity/academy" npm run build
npm run preview --prefix web
```

Every candidate is forced to noindex and excluded from the sitemap. This is a local review build using the saved export, not the published Sanity dataset. Omit the directory variables to restore normal content, and do not deploy a preview build. A single-file variable and its corresponding directory variable cannot be used together.

In the workspace Studio, an authorized editor can create a new marketing landing page, enter the draft's proposed path, enable **Search and social → Hide from search engines**, and paste the candidate JSON into **Page sections**. The check shows the section headings before the editor chooses **Copy sections into draft**. The control copies sections only; the editor must enter the title and SEO fields, replace mirrored source artwork with an uploaded Sanity image, and review every section and form destination. It refuses to replace existing page content and does not publish. Studio sign-in and the account's normal write permissions are required; the project robot tokens are not changed.
