# Amani detail designs

The Figma file contains one canvas with separate top-level frames. The two flow starting points lead to desktop and mobile home. The desktop prototype also has seven destinations from home, two form actions leading to Thank You, and a separate 404 frame. The existing public URL for Eserian is retained. Other local slugs are implementation choices. Sitemap inclusion requires production indexing approval.

| Local route | Figma frame | Intent or behavior |
| --- | --- | --- |
| `/properties/eserian-ngorongoro` | [144:1930](https://www.figma.com/design/kdqktcMqSfhAqtr56ZStRY/amani-collections?node-id=144-1930) | Ngorongoro accommodation, room types, seasons and included activities |
| `/activities` | [156:2101](https://www.figma.com/design/kdqktcMqSfhAqtr56ZStRY/amani-collections?node-id=156-2101) | Safari activities by location, with three section jumps |
| `/restaurants` | [156:2250](https://www.figma.com/design/kdqktcMqSfhAqtr56ZStRY/amani-collections?node-id=156-2250) | Restaurant dining in Arusha and Olduvai, with WhatsApp table requests |
| `/your-route` | [157:2164](https://www.figma.com/design/kdqktcMqSfhAqtr56ZStRY/amani-collections?node-id=157-2164) | Personalized itinerary from planner parameters, excluded from indexing |
| `/thank-you` | [157:2385](https://www.figma.com/design/kdqktcMqSfhAqtr56ZStRY/amani-collections?node-id=157-2385) | Fixture confirmation, excluded from indexing |
| `/our-story` | [157:2431](https://www.figma.com/design/kdqktcMqSfhAqtr56ZStRY/amani-collections?node-id=157-2431) | The Mrosso family and the history of Amani |
| `/contact` | [158:2230](https://www.figma.com/design/kdqktcMqSfhAqtr56ZStRY/amani-collections?node-id=158-2230) | Arusha reservations, contact information and nine questions |
| `/privacy-policy` | [158:2395](https://www.figma.com/design/kdqktcMqSfhAqtr56ZStRY/amani-collections?node-id=158-2395) | Incomplete privacy draft, excluded from indexing |
| `/missing-page` | [158:2468](https://www.figma.com/design/kdqktcMqSfhAqtr56ZStRY/amani-collections?node-id=158-2468) | Unknown URL test returning HTTP 404 |

## Layout and evidence

The 1440px designs are the only matched references for these routes. Smaller screens use the existing menu, stacked sections, horizontally scrollable maps, large buttons and single-column forms. A sticky booking bar starts below the Eserian hero. The 720 × 450 test covers the CSS space available at 200% zoom on a 1440 × 900 display. Physical devices and browser zoom controls were not tested for these pages.

The [audit manifest](../qa/audit.config.json) maps section selectors to Figma frames. [Original text metrics](../qa/figma-nodes.json) and [prototype actions](../qa/page-actions.json) are separate from [browser regression expectations](../qa/expectations.json). The latter track rendered text, styles, geometry, attributes and wrapping. A matching browser baseline does not certify Figma parity.

See [the current ten-page audit](website.md) for the direct 1× full-page exports. The following describes the earlier comparison. The original PNGs and comparison runs are local, outside Git. For six frames the Figma export service limited the long edge to 4096. Their comparison references are 1× composites of original individual sections at the measured Figma coordinates. The capped full exports also remain in qa/references/pages. There is no image scaling in the comparisons. The [reference register](../qa/revisions.json) identifies exact files by SHA-256 because no published version ID was exposed. The Eserian full frame also has a 1440 × 8851 capture to place the sticky reserve bar at the bottom. The ordinary 900px viewport captures retain its browser behavior.

## Content and operation

- Figma provides one property detail page. The remaining five property links and six safari destinations keep their existing external URLs. Navigation to the locally implemented pages is available from desktop and phone.
- The sample itinerary covers seven nights at Eserian and Lamai. Different inputs use the homepage’s allocation rule and existing property summaries. No live inventory, pricing or booking is implied. Selected property and safari are separate fields. Only trip preferences travel through the URL.
- The forms use synthetic requests to the existing preview endpoint. No delivery, storage or provider credentials are enabled. The confirmation copy reports that nothing was sent. Rates, seasonal boundaries, availability and guest permissions need business review.
- The Figma privacy frame ends with placeholder copy. Five table-of-contents entries have no supplied sections. The preview links the four available sections and displays a draft notice. Replace the draft with approved policy text before launch.
- The original homepage screenshots and reports precede this route expansion. See the [local comparison gallery](../reports/pages/release/index.html) for the revised site. The desktop room and rate pairs use pointer input. Keyboard captures preserve the visible focus ring. Tests should run against a local production build. Explicit approval is still needed for a push or deployment.

## Reproduction

Set BASE_URL to the loopback production origin. With the original exports locally available, run the following from the checkout. Use a fresh QA_DIR for a new audit.

```sh
export QA_DIR=reports/pages/new-run
node qa/detail-matrix.mjs chromium
node qa/detail-matrix.mjs webkit
node qa/detail-matrix.mjs webkit --repeat
node qa/detail-frame.mjs
node qa/detail-diffs.mjs chromium
node qa/detail-diffs.mjs webkit
node qa/detail-performance.mjs
QA_DIR="$QA_DIR/retest" node qa/detail-journeys.mjs
```
