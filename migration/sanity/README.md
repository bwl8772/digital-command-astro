# Sanity import

`import.ndjson` is generated from the read-only WordPress MCP export in `../wordpress-export/`.

```sh
npm run sanity:prepare
npm run sanity:preflight
npm run sanity:import
```

The scripts load `studio/.env` and `web/.env`. They accept the repository's existing `SANITY_STUDIO_PROJECT_ID`, `SANITY_STUDIO_DATASET`, and `SANITY_API_TOKEN` names as well as the generic `SANITY_PROJECT_ID`, `SANITY_DATASET`, and `SANITY_API_WRITE_TOKEN` names.

`sanity:preflight` is read-only. It reports deterministic-ID matches and route conflicts. `sanity:import` refuses to replace existing deterministic IDs; after reviewing those documents, an intentional replacement can be run directly with `--commit --replace-existing`.

The import uses deterministic document IDs and `createOrReplace`, so it can be rerun before editors start changing migrated documents. After editorial work begins, use a delta/reconciliation workflow rather than replacing documents blindly.

Imported HTML is sanitized and stored in read-only `legacyHtml` fields so the original content can render immediately. Replace it with structured Portable Text/sections during page-by-page review. Featured images remain on their public WordPress URLs until the media importer uploads them to Sanity and rewrites references.

For a local, non-publishing preview of the imported posts, run:

```sh
npm run preview:posts --prefix studio -- /tmp/digital-command-post-preview.json
```

The command reads the saved export, writes a new review file without overwriting an existing file, and never contacts Sanity. It compares text, link destinations, and image sources, and flags known elements requiring review. The checks do not prove visual or semantic equivalence: review every conversion against the current Sanity document and rendered original, including formatting, link behavior, image crops, and table structure. The saved export may differ from current Sanity content. Do not import this preview directly or overwrite editor changes.

To preview the current published Sanity articles instead, use `npm run preview:live-posts --prefix studio -- /tmp/digital-command-live-post-preview.json`. This uses the existing Studio read token and records each source revision and HTML hash; it does not write to Sanity. Articles that already have structured content or a draft visible to the robot are excluded. The robot may not have permission to see every draft, so an editor must also check drafts and recheck the revision and content immediately before any eventual migration.

Studio's imported post Article field also offers an editor-triggered check and, when that check has no warnings, a button to copy the converted content into the current draft. The control never publishes. An editor needs write access and must compare the draft's formatting, images, links and content with the current article before publishing. Flagged conversions require manual review, and the imported HTML remains available as a read-only reference.

Run `npm run test:imported-post-input --prefix studio` to exercise the control with simulated Studio form state. This does not replace a signed-in end-to-end Studio test.

Converted images use an `Imported image` block containing the original URL, alt text and caption. The Astro renderer resolves mirrored WordPress media to local files; the build rejects missing mirrors. Editors can replace an imported block with a Sanity-uploaded Image when they want to manage that asset in Sanity.

The converter may add `List separation` blocks between adjacent source lists. They have no visible output; keep them when the lists should remain separate.

To render those candidates locally through the Astro template, set both preview-only variables when starting or building the web app:

```sh
CONTENT_SOURCE=export CONVERSION_PREVIEW_FILE=/tmp/digital-command-post-preview.json npm run dev
```

This affects only posts in the offline export preview. It does not update Sanity and must not be used for a production build.

For a repeatable comparison of the generated HTML with the saved export, build with the same two variables and then run `npm run audit:post-preview --prefix studio`. This checks text, local image presence, headings, list items, and link text; it flags list grouping for review. It is not a substitute for visual review or a comparison with live Sanity content.

Never commit the write token. Run Studio validation and the Astro build before publishing the dataset or cutting over traffic.
