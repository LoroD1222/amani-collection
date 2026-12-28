# Amani Collection rebuild screenshot audit

The [frame inventory](rebuild-frames.json) records the 35 current references checked in Figma on 28 December 2026. It includes 22 page frames across 11 page families and 13 overlay and planner-step frames. Expand the inventory of test cases using the listed component groups, including all nine itinerary route variants, and the current prototype interactions.

Use [the rebuild prompt](03-rebuild-master-prompt.md) to implement the new revision. The existing Amani `qa/visual-audit.mjs` takes the screenshots and compares them. [The launcher](audit-rebuild.mjs) validates the revised coverage and original reference files before running the existing engine in Chromium and WebKit.

## Prepare the updated project

From the SafariDigital agent workspace, substitute the path to the isolated Amani rebuild checkout.

```sh
node amani-collection-handoff/audit-rebuild.mjs \
  --project '../amani collection' --init
```

1. Use `qa/audit.rebuild.config.json` in the target checkout. Confirm every route and replace seeded paths if needed. Map visible sections and controls with stable selectors. Add overlay and planner steps, waits for visible outcomes, and fixture responses for successful and failed enquiries. Add the remaining component variants and the verified 404 and legal or legacy routes as cases.
2. Export each matching frame from the current Figma revision at its native width and height as a 1× PNG. Store it at the path specified in the config, relative to `qa/`. Record the Figma revision or export date and its SHA-256 digest. `shasum -a 256 path/to/reference.png` prints the digest. Add separate section or state references and required widths wherever Figma supplies them.
3. Verify the route, asset identity, crop, layout, labels, actions and focus per case. Use a mocked flow for booking and enquiry screens. Exports and QA reports belong outside the public website assets.

## Run the comparisons

```sh
# Check frame coverage and the frozen originals before launching browsers.
node amani-collection-handoff/audit-rebuild.mjs --project '../amani collection'

# Run one baseline pass against a running production build.
node amani-collection-handoff/audit-rebuild.mjs --project '../amani collection' \
  --base http://127.0.0.1:3124 --runs 1 --round 1 --out /tmp/amani-rebuild-baseline

# Run the final full repeat matrix, 15 captures per configured case and engine.
node amani-collection-handoff/audit-rebuild.mjs --project '../amani collection' \
  --base http://127.0.0.1:3124 --out /tmp/amani-rebuild-final-15
```

Use fresh report directories. Each engine writes a `report.md`, `report.json`, screenshots and matching-reference diffs via the existing runner. Use its `--case` and `--width` options directly when fixing a specific part of the site. Capture the live animation timelines separately from these settled-state screenshots.
