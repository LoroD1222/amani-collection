# Amani Collection rebuild

The production preview runs on [port 3124](http://127.0.0.1:3124). The [local audit viewer](http://127.0.0.1:3126) reads completed case files as the browsers finish. Reload it for the latest counts.

## Pages and interactions

| Destination | What to check |
| --- | --- |
| [Home](http://127.0.0.1:3124/) | Hero controls, stays menu, filters, destination map, activities and dining, reviews, FAQs and planner entry |
| [Eserian Ngorongoro](http://127.0.0.1:3124/properties/eserian-ngorongoro) | Room and season selections, activities, road options, lunch choices, photo viewer and booking |
| [Amani Safari Lodge](http://127.0.0.1:3124/properties/amani-safari-lodge) | Garden dining, lodge rooms, seasonal rates and booking |
| [Amani Lamai Luxury Camp](http://127.0.0.1:3124/properties/amani-lamai-luxury-camp) | Tents, river crossing, sundowners and enquiries |
| [Amani Farmhouse](http://127.0.0.1:3124/properties/amani-farmhouse) | Room choices, activities, dinner, rates and booking |
| [Lobo Luxury Lodge](http://127.0.0.1:3124/properties/lobo-luxury-lodge) | Villa choices, wildlife, getting there, pricing and enquiries |
| [Lobo Luxury Camp](http://127.0.0.1:3124/properties/lobo-camp) | Camp activities, lions, bush dining and rates. The existing public slug is preserved. |
| [Activities](http://127.0.0.1:3124/activities) | Activity filters and details, nine safari itineraries and individual day selectors |
| [Our story](http://127.0.0.1:3124/our-story) | Origin story and timeline |
| [Restaurants](http://127.0.0.1:3124/restaurants) | Location filters, restaurant details, dishes and booking links |
| [Trip planner](http://127.0.0.1:3124/plan-your-trip) | Nights at each stay, month, party, activities, traveller details and fixture confirmation |

The existing contact, privacy, itinerary and confirmation URLs are covered. A missing path returns HTTP 404. The frame map retains the source node and actual native dimensions. Four mobile originals have a different native height from the handoff. Those entries also retain the originally supplied height.

## Figma and motion

[Page 1 in Figma](https://www.figma.com/design/kdqktcMqSfhAqtr56ZStRY/amani-collections?node-id=6-44) supplied the imagery, labels and component variants. The source map covers the 35 supplied frames and 11 more native gallery frames. The JSON beside the runner identifies section crops, variant nodes, visible controls, prototype triggers, destinations, durations and easing. Image hashes and native dimensions are checked before the full audit starts.

The hero can be paused and stops advancing when it is offscreen or the document is hidden. Room and gallery changes replay their opacity transitions on selection. The CSS uses 300 ms ease-out for the gallery and the supported navigation dissolve. Card expansion, selected room changes and form transitions approximate Smart Animate. The local motion check records desktop and phone-sized playback, samples the actual gallery animation at the beginning, midpoint and end, and checks reduced motion. A 4× CPU slowdown simulates a slower phone. The zoom check measures all 11 primary pages using Chromium’s actual 200% browser zoom. The responsive suite also includes a 720 × 450 CSS-pixel viewport at DPR 2. Real handset playback and WebKit’s system-level browser zoom remain unverified.

## Audit interpretation

The configured native tolerance is 1% differing pixels with the same image size. The report counts discrepancies and blocked captures as findings. Cases without an original at that width only establish responsive coverage. The 15 numbered passes cover design checks and interactions. The final matrix opens fresh browser contexts for each configured route, state and width in each of 15 rounds. Identical captures share storage by content hash after the browser takes the screenshot.

Known design differences include type positioning, photo crops, section heights, and several overlay compositions. Conditional prototype behavior and device performance still need design review. Where a question has no supplied answer the site links to the reservations team. The preview uses synthetic enquiry replies. An approved delivery provider and a verified recipient are prerequisites for sending live requests.

## Reproduce locally

Use a clean output directory to preserve earlier results. Local frozen reference PNGs live under `qa/references/rebuild` and the reports live under `reports/rebuild`. Those large files are excluded from Git and from the deployed website.

```sh
npm run lint
npm run build -- --webpack
npm run typecheck
npm run start -- --hostname 127.0.0.1 --port 3124
```

From a second terminal run the coverage preflight, repeat matrix and independent interaction checks.

```sh
node qa/audit-rebuild.mjs
node qa/audit-rebuild.mjs --base http://127.0.0.1:3124 --runs 15 --jobs 4 --parallelEngines --out reports/rebuild/new-run
QA_DIR=reports/rebuild/new-journeys node qa/rebuild-journeys.mjs
QA_DIR=reports/rebuild/new-motion node qa/rebuild-motion-check.mjs
QA_DIR=reports/rebuild/new-variants node qa/rebuild-variant-check.mjs
node qa/rebuild-media-check.mjs
node qa/rebuild-breakpoints.mjs
node qa/rebuild-zoom.mjs
node qa/image-budget.mjs
node qa/serve-rebuild-report.mjs
```

The local viewer reads the original delivery's `final-15`, `verified-journeys` and `motion-check` directories. The standalone HTML and the per-run JSON and Markdown files can also be opened directly.
