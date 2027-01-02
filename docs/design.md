# Design and route inventory

[Prototype](https://www.figma.com/proto/kdqktcMqSfhAqtr56ZStRY/amani-collections?node-id=6-44&page-id=0%3A1) · [Inspectable frame](https://www.figma.com/design/kdqktcMqSfhAqtr56ZStRY/amani-collections?node-id=6-44) · [Audit manifest](../qa/audit.config.json) · [Interactions](../qa/interactions.json) · [Asset identifiers](../qa/assets.json)

The [full site map](website.md) lists all ten routes. The homepage is `/`. See [the nine additional designs](pages.md) for the rest of the route map. The 24 December 2026 full-page export set contains Amani home, version 2 (6:44, 1440 × 14101) and [Amani home, mobile](https://www.figma.com/design/kdqktcMqSfhAqtr56ZStRY/amani-collections?node-id=118-1080) (118:1080, 390 × 12657). The live desktop frame is 8px taller than the original written brief. The [SHA-256 catalogue](../qa/revisions.json) identifies each 1× export in this revision. The connector exposed no published Figma version ID. The older phone study 129:1628 is excluded. The later inspection found nine additional desktop frames and no dedicated phone or tablet designs for those routes.

Each section uses `[data-audit-section="ID"]` where ID is the first column below. The fixed phone navigation uses `.bottom-bar` at 130:2613. See [exact browser expectations](../qa/expectations.json), [Figma layer measurements](../qa/figma-nodes.json) and the [prototype actions](../qa/interactions.json) for the 49 desktop and 63 phone interactions and related component sets. The hidden menu instance has no usable standalone rendered reference. The mobile menu, dialogs and fixture results have behavioral and screenshot evidence even where no equivalent comparison image exists.

| Section | Desktop | Phone | Desktop top / height | Copy, assets, interactions and destinations |
| --- | --- | --- | --- | --- |
| hero | 29:751 | 120:1788 | 0 / 1097 | “Wake up by the Mara” opens a four-scene sequence with original masks, map artwork and logo. 29:128 → 29:193 → 29:260 → 29:327, seven seconds and 700ms dissolve. Selecting with arrows, Enter or touch stops playback per 29:455, 29:520, 29:586 and 29:652. Reduced motion starts paused. Lobo links open the public property pages. Navigation jumps to the named sections. |
| stays | 7:192 | 120:1858 | 1097 / 2342 | “Luxury in wild Tanzania” and six property tiles in Figma order. The unfiltered view reads “All locations” on desktop and “All” on phone. Arusha, Ngorongoro and Serengeti yield 2, 1 and 3 stays. The region query and history restore the filter. Eserian opens its local stay page. The other properties retain the public destinations in the SEO map. |
| activities | 7:223 | 121:1535 | 3439 / 1026 | “One day on safari” starts at Game drive 36:558. Balloon 36:456, Walking 36:660, Sundowners 36:762 and Dinner 36:864 each show the matching photo, time, description, place and cost. More activities opens `/activities`. Plan jumps to the planner. |
| our-story | 8:101 | 122:1375 | 4465 / 1061 | “Amani means peace” uses the resting lioness and white logo with both fades. The CTA opens `/our-story`. |
| locations | 62:1386 | 122:1975 | 5526 / 924 | “Find your way” uses the relief, parks, lakes, roads, pin and scale exports with map attribution. Panel order is Farmhouse 62:765, Safari Lodge 62:871, Eserian 62:980, Lobo Lodge 62:1089, Lobo Camp 62:1198 and Lamai 62:1307. Five pins share six entries. The Lobo pin opens Lodge, both Lobo rows use the same road. Selected arrow opens the property. |
| ready-made-safaris | 65:1162 | 123:1480 | 6450 / 1668 | “How long have you got?” Six original photo and cutout pairs. 76:1104, 76:1113, 76:1122, 76:1131, 76:1140 and 76:1149 use the exact Amani Safari URLs below, opening a new tab so the chosen itinerary remains in the form. 65:1151 opens the operator homepage. |
| dining | 59:712 | 123:1548 | 8118 / 1366 | “Come hungry” layers the garden lunch photo and flower mask. 59:728 jumps to the planner. Olduvai 59:730 and Farmhouse 59:735 jump to the corresponding restaurant sections on `/restaurants`. |
| find-your-room | 31:643 | 124:1661 | 9484 / 800 | “Find your room” opens on the Eserian King suite. Lamai Camp 31:578, Safari Lodge 31:598 and Farmhouse 31:618 change the room, photograph, description and link to the selected stay. |
| reviews | 27:203 | 124:1691 | 10284 / 1054 | “After staying with us” uses four revised cards, credited in the frame, and the supplied Tripadvisor logo. The three smaller photos open the gallery. See review caveats below. |
| questions | 8:238 | 125:1582 | 11338 / 711 | “Before you pack” uses the revised lion photograph. All five answers come from Figma instance overrides. 58:725 starts open, 58:731, 58:737, 58:743 and 58:749 closed. Each toggles between 58:710 and 58:716 independently. |
| plan-your-trip | 8:271 | 125:1620 | 12049 / 909 | Wildebeest crossing, route markers, regional cards and three counters. Initial state is July, seven nights, two adults, Ngorongoro and Serengeti. Get my route leads to `/your-route`. One optional selection maps to separate property or safari fields. |
| footer | 66:1104 | 125:1743 | 12958 / 1143 | “Karibu” with giraffe cutout, contact links, WhatsApp, existing property links, internal navigation and the local privacy draft. No social icons or profiles were supplied in this frame. |

## Behavior and outstanding approvals

- At 960px and below the menu uses a native dialog. At 700px and below the phone reference guides the hero, fixed bottom navigation, horizontal card collections, map and selected property, dining, room controls, trip planner and footer. The phone hero advances at six seconds with an 800ms dissolve. Keyboard and touch selection pause it. The additional play control and the footer clearance preserve usability. The phone filter reads “All”.
- The selected property adds its region to the plan. A visitor can remove it. The preview allocates nights equally, assigning spare nights to later stops. Each stop needs at least one night. The limits of 60 nights, 30 adults and 30 children are implementation choices. These are indicative itineraries, with no availability lookup.
- Internal jumps, mobile menu, review photo gallery, stepper bounds, extra playback control, enquiry dialog and fixture messages are adaptations where click behavior or screens were absent. Browser smooth scrolling handles section navigation. Clay buttons use a darker tone for text contrast. The current public site confirms the property, story, privacy, reservation email, local phone and WhatsApp destinations. Confirm which public detail pages will survive cutover.
- Use only synthetic data. The fixture accepts validated JSON, rejects cross-site writes and bots, limits body size and repeated requests, and never writes to storage or sends a message. Preview protection is local loopback plus noindex headers. No hosted access controls have been verified. Sanity is deferred until an editing workflow is agreed.
- The four review cards are from the later Figma frame. The [Tripadvisor listing](https://www.tripadvisor.com/Hotel_Review-g23352548-d20183642-Reviews-Amani_Safari_Lodge-Olorieni_Arusha_Arusha_Region.html) corroborates the rating. Its indexed review total differed from 203, so neither that count nor the award is shown. One [October 2025 excerpt](https://www.tripadvisor.com/Hotel_Review-g23352548-d20183642-Reviews-or30-Amani_Safari_Lodge-Olorieni_Arusha_Arusha_Region.html) was independently located. Confirm source URLs and reuse rights for all quotes and guest photographs before launch. Reconfirm quoted rates, inclusions, check-in policies and both December 2026 Lobo statuses before publication.

The Lake Natron sunrise image used in Activities and the itinerary day cards is distributed under the standard Unsplash License. [Source image](https://unsplash.com/photos/CzjRYNAMaN0), [license](https://unsplash.com/license).

## Lobo Camp activity photography

The five Lobo Camp activity cards use AVIF crops of Amani’s supplied photos from the “Lobo Camp, where to go” component. The crops retain the original subjects and keep each one in frame as its card expands. [Figma component](https://www.figma.com/design/kdqktcMqSfhAqtr56ZStRY/amani-collections?node-id=548-10451)

| Card | Original asset ID |
| --- | --- |
| Game drives | `81ffa284d4de111f131103e4c8008f2d3011a3be` |
| Night drives | `d4d428a8688fe299630576a19dbf7816ea6ff993` |
| Walking safaris | `31bad8e76105a40e77c4638cf881320666bc05c8` |
| The Mara River | `c2b878f4725385ae295afc25deef4da2fea69668` |
| Central Serengeti | `560a8dddca065024489284db65151ae9d2da57e5` |

## Responsive photo exports

The larger WebP variants retain the asset IDs of their Amani-supplied originals. The Farmhouse closing banner uses the house and pool on desktop (`ac0e5277ccb61447ee76e1f5b6817be6ed228d44`) and the portrait of the pool and loungers on phones (`37b4f0d150bc85e3b36867cd63f75ee27536ea77`). The Eserian closing banner uses the cheetahs from its safari section (`4ba39c1de32651335fb422678bf940d47dc57835`). [Figma asset inventory](https://www.figma.com/design/kdqktcMqSfhAqtr56ZStRY/amani-collections)

Itinerary stops with a larger photo already assigned to their destination reuse that photo in place of the 300-pixel design exports.

The default phone directions maps are rendered from the original terrain, vector routes, pins and Amani photos in the mobile Figma frames. The property pages use detail exports up to 1170 px wide with vector labels. The itinerary terrain uses the 2880 px original as AVIF with a WebP fallback. The map sources remain OpenStreetMap contributors, SRTM and Mapzen. [Lamai map layers](https://www.figma.com/design/kdqktcMqSfhAqtr56ZStRY/amani-collections?node-id=554-8954), [Safari Lodge map layers](https://www.figma.com/design/kdqktcMqSfhAqtr56ZStRY/amani-collections?node-id=554-8602), [itinerary source frame](https://www.figma.com/design/kdqktcMqSfhAqtr56ZStRY/amani-collections?node-id=327-3236)
