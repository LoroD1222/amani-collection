# Amani Collection

The Next.js App Router project serves one approved homepage at `/`. Editorial data lives in [components/content.ts](components/content.ts) and [components/questions.json](components/questions.json). Typography and photography are local. [Design inventory](docs/design.md) · [SEO map](docs/search.md) · [Draft PR](docs/draft-pr.md).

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

Use a fresh output directory for each visual run. The functional runner accepts a loopback BASE_URL, QA_DIR and optional CHROMIUM_PATH and WEBKIT_PATH. Its server tests make 11 synthetic POSTs. Allow the one-minute throttle window to reset between repeated runs. The supplied comparison runner accepts CHROMIUM_PATH and blocks non-GET writes except explicit mocks. Functional tests record layout, axe findings and timings in reports/functional. Browser and report folders are local.

The visual manifest checks copy, controls, links, images and desktop styles. The `figmaBox` entries are design bounds. The `at.1440` entries capture the browser regression baseline, independent of the Figma PNG comparisons. Preserve the exported references under qa/references/home-1440 when moving this checkout. These renders and raw exports are excluded from Git. See [the inventory](docs/design.md) for revision and crop bounds. A missing required PNG fails the runner.

## Release

The connected GitHub account is LoroD1222. Origin is [LoroD1222/amani-collection](https://github.com/LoroD1222/amani-collection), initially empty. Local main contains the tooling base. The implementation lives on codex/amani-home. Confirm the authorized Lovra identity and Vercel mapping, rights for the public repository, and permission to publish before creating any remote branch or draft PR. An empty origin needs the base branch established first.

Confirm the canonical host, migration plan for existing detail URLs and production content before release. Configure actual delivery separately, with server-only credentials, sender and recipient verification, a durable rate limiter and controlled receipt test. No delivery provider or CMS is configured. Review Vercel access protection before any preview. Verify the exact Git SHA on Vercel, then recheck robots, sitemap, all linked paths, rendering and receipt on the approved public hostname after authorized promotion. Indexing is opt-in with VERCEL_ENV=production and ALLOW_INDEXING=true at build time. The flags do not activate delivery.
