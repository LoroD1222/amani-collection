# Website route map

Inspected the full [Figma canvas](https://www.figma.com/design/kdqktcMqSfhAqtr56ZStRY/amani-collections?node-id=6-44) on 24 December 2026 EAT. All ten screens were present in the checkout at 62349cb. [Prototype destinations](../qa/prototype-links.json) include the desktop and phone flows, external URLs and scroll targets. The [local evidence gallery](../reports/site/index.html) contains the updated comparisons and 15 review rounds.

| Page | Route | Frame | Status | Entry links | Expected behavior | Open item or qualification |
|---|---|---|---|---|---|---|
| Homepage | `/` | [6:44](https://www.figma.com/design/kdqktcMqSfhAqtr56ZStRY/amani-collections?node-id=6-44) | Implemented | Brand link, recovery buttons and shared section links | Filter all six stays, select rooms and regions, open reviews and questions, build a route or enquire directly. | Mobile frame 118:1080. The original brief asks for All six. Desktop Figma says All locations. The review count and award need confirmation. |
| Eserian Ngorongoro | `/properties/eserian-ngorongoro` | [144:1930](https://www.figma.com/design/kdqktcMqSfhAqtr56ZStRY/amani-collections?node-id=144-1930) | Implemented | Stays tile, map, footer | Choose a room and season. Refresh, share or use Check dates to carry the selection into Contact. | Confirm current rates and inclusions. |
| Activities | `/activities` | [156:2101](https://www.figma.com/design/kdqktcMqSfhAqtr56ZStRY/amani-collections?node-id=156-2101) | Implemented | Header, activity overview, footer | Jump to Serengeti, Ngorongoro or Arusha, then open the homepage planner. | — |
| Restaurants | `/restaurants` | [156:2250](https://www.figma.com/design/kdqktcMqSfhAqtr56ZStRY/amani-collections?node-id=156-2250) | Implemented | Dining navigation, two restaurant cards, footer | Deep link to either Arusha restaurant and use Book a table to open WhatsApp. | The WhatsApp link was checked without sending a message. |
| Your Route | `/your-route` | [157:2164](https://www.figma.com/design/kdqktcMqSfhAqtr56ZStRY/amani-collections?node-id=157-2164) | Implemented | Get my route in the homepage planner | Refresh a custom itinerary, edit the trip, retry or submit. Trip fields stay separate from notes. | The direct URL shows the Figma sample. Custom trips use the existing planner allocation. Fixture only. |
| Thank You | `/thank-you` | [157:2385](https://www.figma.com/design/kdqktcMqSfhAqtr56ZStRY/amani-collections?node-id=157-2385) | Fixture confirmation | Successful Contact, itinerary or direct enquiry | Show preview confirmation after mock acceptance and return home. Excluded from indexing. | Confirmation explicitly says no enquiry was sent or saved. |
| Our Story | `/our-story` | [157:2431](https://www.figma.com/design/kdqktcMqSfhAqtr56ZStRY/amani-collections?node-id=157-2431) | Implemented | Header, Read our story, footer | Read the timeline, return to stays or contact the team through Talk to us. | — |
| Contact and Questions | `/contact` | [158:2230](https://www.figma.com/design/kdqktcMqSfhAqtr56ZStRY/amani-collections?node-id=158-2230) | Implemented | Check dates, Questions, Talk to us | Carry through a selected stay, toggle nine questions, validate, retry and reach Thank You. | Fixture only. |
| Privacy Policy | `/privacy-policy` | [158:2395](https://www.figma.com/design/kdqktcMqSfhAqtr56ZStRY/amani-collections?node-id=158-2395) | Draft | Privacy policy in the footer | Follow four available section anchors. Draft excluded from indexing. | Five sections and final legal copy are missing from the design. |
| Page Not Found | `/missing-page` | [158:2468](https://www.figma.com/design/kdqktcMqSfhAqtr56ZStRY/amani-collections?node-id=158-2468) | Implemented | Any unmatched path | Return HTTP 404, return home or open WhatsApp. | The example URL exercises the catch-all error page. |

## Design boundaries

The 1440px frames cover all ten routes. Home also has a 390px reference at 118:1080. The full-page exports were obtained directly at 1×. Older original section and state exports are retained for unchanged layers. [Export checksums](../qa/revisions.json) identify the tested revision because no published Figma version ID was exposed.

The desktop and mobile home prototypes have different menu destinations. The mobile home menu jumps within home. The desktop header and detail menus link directly to the separate pages. On mobile, the corresponding cards and section CTAs also open the detail pages. The prototype supplies one stay page. Five other stays retain existing public URLs and all six safari cards use the supplied off-site links. The table request opens WhatsApp. Check dates uses the contact form with room and season preferences because Figma specifies no booking service.

The hidden menu layer exports as a single pixel. Its layout and actions are checked against layer metrics and browser screenshots. No private data is included in itinerary or stay URLs. Preview enquiries are synthetic and the success message discloses that no delivery occurs. The privacy design omits How we collect it, Cookies, Who we share it with, International transfers and Keeping it safe. The policy page remains a draft.

## Review and retest

Run from the checkout with the production server running and the Playwright browsers installed. Use the correct local BASE_URL and a new output directory. The large original comparison images and browser logs stay outside Git. The [manifest](../qa/audit.config.json) specifies stable section and state selectors. The [text and asset audit](../reports/site/coverage.json) maps controls to the corresponding Figma section. [Text exceptions](../reports/site/text-review.json) distinguish combined or clipped text, input placeholders and missing content.

```sh
export BASE_URL=http://127.0.0.1:3134
export QA_DIR=reports/new-review
node qa/site-coverage.mjs
node qa/site-exceptions.mjs
QA_DIR="$QA_DIR/flows" node qa/site-journeys.mjs
QA_DIR="$QA_DIR/details" node qa/detail-journeys.mjs
QA_DIR="$QA_DIR/home" node qa/check.mjs
QA_DIR="$QA_DIR/motion" node qa/motion.mjs
node qa/detail-performance.mjs
for engine in chromium webkit
do
  node qa/visual-audit.mjs --base "$BASE_URL" --config qa/audit.config.json --commit "$(git rev-parse HEAD)" --engine "$engine" --round 15 --out "$QA_DIR/$engine"
done
node qa/detail-matrix.mjs webkit --repeat
```

The visual runner returns a nonzero status when image comparisons exceed tolerance. See the separate inventory failures, comparison dimensions and screenshot links in each engine report. A stable screenshot can still differ from the frame. The [handoff report generator](../qa/site-report.mjs) joins this review’s archived before, full-matrix and per-route runs. Use the individual engine reports for a standalone run. Existing files are preserved when rerunning the visual runner into a new folder.

The latest change affects only the Our Story courtyard source, sizes and crop. The adjacent layer name requests a future family photo. The preview uses the image currently in Figma. Full-page Figma exports supersede the composite references from the previous audit.
