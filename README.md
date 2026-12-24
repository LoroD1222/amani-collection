# Amani Collection

See the [complete route map](docs/website.md) and [local comparison report](reports/site/index.html).

The Next.js App Router project serves the homepage, eight linked pages and a custom 404 response. See the [detail routes and evidence](docs/pages.md). Editorial data lives in [components/content.ts](components/content.ts) and [components/questions.json](components/questions.json). Typography and photography are local. [Design inventory](docs/design.md) · [SEO map](docs/search.md) · [Draft PR](docs/draft-pr.md).

## Local preview

Use a current Node.js release compatible with Next.js 16, then run these commands from the project directory.

```sh
npm ci
npm run lint
npm run typecheck
npm run build
npm start -- -H 127.0.0.1 -p 3124
```

Open [the production build](http://127.0.0.1:3124). Use `npm run dev` for editing. No keys are needed. The trip form uses synthetic data only and cannot deliver enquiries. Preview meta tags and headers prohibit indexing.

## Verification

In another terminal, with the production build running, use the following commands.

```sh
npx playwright install chromium webkit
npm test
node qa/visual-audit.mjs --base http://127.0.0.1:3124 --config qa/audit.config.json --out reports/visual --commit "$(git rev-parse HEAD)"
```

Use an empty output folder for every run. Add `--engine webkit` or `--engine chromium`, `--round 14` or `--round 15`, and `--jobs 2` to the visual command. BASE_URL defaults to the loopback preview. QA_DIR sets the functional output folder. CHROMIUM_PATH and WEBKIT_PATH override the Playwright browser paths. Browser runs mock writes by default. The optional isolated server fixture tests require CHECK_LOCAL_SERVER=1.

```sh
QA_DIR=reports/journeys node qa/journeys.mjs
QA_DIR=reports/motion node qa/motion.mjs
node qa/recapture.mjs repeats 1440,390,360 10
```

Keep the original local [exports](qa/references) with the checkout when moving it. Large exports and generated reports are excluded from Git. The visual runner checks the SHA-256 digests of references during comparison. The [reference catalogue](qa/revisions.json) stores all export dimensions, identities and hashes. [Design layers](qa/figma-nodes.json) hold original type, fill, image and geometry measurements. The [browser expectations](qa/expectations.json) hold section-relative DOM measurements and exact strings, attributes, links, line counts and computed styles for each case. Direct text matches include a Figma layer ID and bounds. Other rows use the state or section node. Browser values are regression expectations, independent of the Figma measurements. WebKit style and layout deviations from Chromium are logged separately. Both engines compare the original Figma images and check the content and attributes.

For an intentional change, add `--record` to the visual command with a new output directory. Review observations.json before running `node qa/freeze.mjs reports/visual/observations.json reports/proposed.json`. Review the resulting differences before changing the browser expectations. This workflow never updates design images.

## Release

The connected GitHub account is LoroD1222. Origin is [LoroD1222/amani-collection](https://github.com/LoroD1222/amani-collection), initially empty. Local main contains the tooling base. The implementation lives on codex/amani-home. Confirm the authorized Lovra identity and Vercel mapping, rights for the public repository, and permission to publish before creating any remote branch or draft PR. An empty origin needs the base branch established first.

Confirm the canonical host, migration plan for existing detail URLs and production content before release. Configure actual delivery separately, with server-only credentials, sender and recipient verification, a durable rate limiter and controlled receipt test. No delivery provider or CMS is configured. Review Vercel access protection before any preview. Verify the exact Git SHA on Vercel, then recheck robots, sitemap, all linked paths, rendering and receipt on the approved public hostname after authorized promotion. Indexing is opt-in with VERCEL_ENV=production and ALLOW_INDEXING=true at build time. The flags do not activate delivery.
