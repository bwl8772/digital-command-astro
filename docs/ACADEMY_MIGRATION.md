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
