# Amani Collection rebuild

The [local production preview](http://127.0.0.1:3124/restaurants) and [final verification report](http://127.0.0.1:3126/reports/rebuild/verification/index.html) use site revision `bb41e2e5021c69aa274d8a093910db8c5bc88ef5`. The [earlier delivery report](http://127.0.0.1:3126/reports/rebuild/index.html) retains the previous run.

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

Above 960 px, Stays opens a six-property list anchored under its trigger. On smaller screens the main menu opens as a left drawer, with Stays expanding inline. Escape collapses the list and then closes the drawer.

The rounded glass main navigation was added at the user's request after the Figma exports. Its shared highlight follows hover, keyboard focus and the selected route above 960 px. The glass bar is 58 px high at 1038 px, with 44 px link targets. Position moves over 580 ms, width over 480 ms and opacity over 200 ms. Main-menu links share the same pill between pages during a 300 ms page crossfade. Reduced motion makes these changes immediate. [Watch the menu in WebKit](http://127.0.0.1:3126/reports/rebuild/verification/drawer-final/glass-navigation/webkit/switching.webm).

[Page 1 in Figma](https://www.figma.com/design/kdqktcMqSfhAqtr56ZStRY/amani-collections?node-id=6-44) supplied the imagery, labels and component variants. The source map covers the 35 supplied frames and 11 more native gallery frames. The JSON beside the runner identifies section crops, variant nodes, visible controls, prototype triggers, destinations, durations and easing. The preflight checks the SHA-256 digests and dimensions of all 46 native page and overlay exports. Nine current itinerary components add 1440 × 750 composed map references. Five December 24 desktop legacy pages and their December 23–24 section exports are compared separately. Those older frames are no longer present in the current Figma canvas.

The [motion inventory and recordings](http://127.0.0.1:3126/reports/rebuild/verification/motion.html) pair prototype values with browser measurements. The desktop home hero dissolves for 700 ms on a seven-second timer. On phone it dissolves for 800 ms on a six-second timer. Selecting a phone slide manually uses the separate 350 ms ease-out variant. Autoplay pauses outside the viewport, when the tab is hidden, on manual selection and under reduced motion.

The restaurant turning table has five independently positioned plate cutouts. Desktop interpolates their positions, scales and opacities over 700 ms ease-in-out. The phone variants dissolve over 350 ms ease-out. Tests cover direct selection, swipe reversal, keyboard selection, the last-to-first boundary, resize, focus after closing a restaurant and reduced motion. The native checks use ten individual component exports. A separate capture reproduces the 1146 × 1074 annotated viewport.

Each itinerary has selectable map markers, selected-day roads and a corresponding card. Desktop uses the original coordinate system. The phone map pans to the selected stop and the day controls remain available underneath it.

The mobile planner pushes the next and previous steps in opposite directions for 350 ms. The gallery uses 300 ms on desktop and 250 ms on phone. Playback footage and sampled browser frames are linked separately. Room changes, dates, rates, FAQs, galleries and itinerary selectors have functional evidence. Several Smart Animate families still need layer-by-layer visual sign-off.

Chromium's 390 px gallery recording uses 4× CPU throttling. The zoom check uses actual 200% browser zoom on eleven primary pages in Chromium. Physical handset performance and WebKit system-level zoom remain open.

## Audit interpretation

All 15 rounds finished in Chromium and WebKit on `bb41e2e`. The [numbered receipts](http://127.0.0.1:3126/reports/rebuild/verification/passes.html) cover 4,530 route, state, width and browser observations and 36,030 screenshots. Of 8,250 comparisons with a reference, 463 met the 1% tolerance and 7,787 differed. The other 27,780 screenshots have no paired reference. All required matrix captures completed. Counting the final round once, 6 of 92 current whole-frame comparisons met tolerance.

The two Chromium journey profiles passed on repeat after initial timeouts, and the WebKit phone itinerary selection passed when the motion suite was repeated. The report retains both attempts. The open drawer and popover passed all six automated accessibility scans in addition to the 164 route and state scans.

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

The final report builder uses the frozen references in `qa/references/rebuild`, the Figma metadata cache in `.design/rebuild`, and the final browser recordings and receipts in `reports/rebuild/verification/drawer-final`. Their paths are local to this checkout. From the repository root, run `python3 qa/verification-report.py motion elements` after the final browser run to generate the route pages, individual layer measurements, motion table and pass summary. View them through the local evidence server so that absolute links to images and reference crops resolve.

Additional fixture and discrepancy checks can use fresh output directories.

```sh
QA_DIR=reports/rebuild/new-map-check node qa/rebuild-map-bounds.mjs
QA_DIR=reports/rebuild/new-menu-check node qa/rebuild-glass-navigation.mjs
QA_DIR=reports/rebuild/new-accessibility node qa/rebuild-accessibility.mjs
QA_DIR=reports/rebuild/new-edges node qa/rebuild-interaction-edges.mjs
DISH_REFERENCE_DIR=reports/rebuild/verification/dishes/references QA_DIR=reports/rebuild/new-dishes node qa/dish-comparisons.mjs
```
