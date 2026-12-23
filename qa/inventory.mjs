// A CSS + content regression snapshot is separate from the original design measurements.
// No changing attributes, query strings, or browser metrics are written to a Figma reference.
export async function inspectRows(locator) {
  return locator.evaluate((root) => {
    const query =
      'a,button,h1,h2,h3,h4,h5,h6,p,label,summary,li,figcaption,blockquote,legend,input:not([hidden]),textarea,select,[role="button"],[role="tab"],strong,small,b,output,img,.map-layer,.headline,.cta i,[data-audit-text],span,nav,form';
    const base = root.getBoundingClientRect();
    function path(el) {
      if (el === root) return ":scope";
      if (el.dataset.audit) return '[data-audit="' + el.dataset.audit + '"]';
      const siblings = [...el.parentNode.children].filter(
        (s) => s.localName === el.localName,
      );
      return (
        path(el.parentElement) +
        " > " +
        el.localName +
        (siblings.length <= 1
          ? ""
          : ":nth-of-type(" + (siblings.indexOf(el) + 1) + ")")
      );
    }
    const rows = [];
    for (const el of root.querySelectorAll(query)) {
      const b = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      if (
        !b.width ||
        !b.height ||
        style.visibility === "hidden" ||
        el.closest('[aria-hidden="true"].scene') ||
        el.closest(".sr-only") ||
        style.clipPath === "inset(50%)"
      )
        continue;
      const attributes = Object.fromEntries(
        [
          "href",
          "target",
          "role",
          "aria-expanded",
          "aria-selected",
          "aria-pressed",
          "aria-label",
          "aria-controls",
          "aria-current",
          "aria-haspopup",
          "src",
          "alt",
          "data-photo",
          "name",
          "disabled",
          "type",
          "required",
          "maxlength",
        ]
          .filter((k) => el.hasAttribute(k))
          .map((k) => [k, el.getAttribute(k)]),
      );
      const keys = [
        "font-family",
        "font-size",
        "font-weight",
        "line-height",
        "letter-spacing",
        "text-align",
        "color",
        "background-color",
        "border-radius",
        "border-top",
        "opacity",
        "object-fit",
        "object-position",
        "filter",
        "padding",
        "gap",
        "outline",
      ];
      const styles = Object.fromEntries(
        keys.map((k) => [
          k,
          style.getPropertyValue(k).replace(location.origin, ""),
        ]),
      );
      if (style.backgroundImage !== "none")
        styles.backgroundImage = style.backgroundImage.replaceAll(
          location.origin,
          "",
        );
      // Chromium includes option labels in the enclosing label's innerText.
      // WebKit excludes them. Check option order and selection explicitly.
      if (el.localName === "select") {
        attributes.options = [...el.options].map((o) => [o.text, o.value]);
        attributes.selected = el.value;
      }
      const content = el.querySelector("select")
        ? el.textContent
        : el.innerText;
      const text = (content ?? "").replace(/\s+/g, " ").trim();
      const box = [b.x - base.x, b.y - base.y, b.width, b.height].map(
        Math.round,
      );
      const wraps = [];
      for (const n of el.childNodes) {
        if (n.nodeType !== Node.TEXT_NODE || !n.textContent.trim()) continue;
        const range = document.createRange();
        range.selectNode(n);
        for (const r of range.getClientRects())
          if (r.width)
            wraps.push([
              Math.round(r.x - b.x),
              Math.round(r.y - b.y),
              Math.round(r.width),
              Math.round(r.height),
            ]);
      }
      rows.push({
        selector: path(el),
        tag: el.localName,
        text,
        box,
        wraps,
        styles,
        attributes,
      });
    }
    return rows;
  });
}
export function compareRows(expected, observed, manifest, engine, tolerance) {
  const failures = [],
    differences = [];
  const rows = new Map(observed.map((row) => [row.selector, row]));
  for (const item of expected) {
    const row = rows.get(item.selector);
    if (!row) {
      failures.push("Missing " + item.selector);
      continue;
    }
    rows.delete(item.selector);
    for (const key of ["text", "attributes", "tag"]) {
      if (JSON.stringify(row[key]) !== JSON.stringify(item[key]))
        failures.push(
          item.selector +
            " " +
            key +
            " differs · " +
            JSON.stringify(row[key]).slice(0, 120),
        );
    }
    const style = manifest.styles[item.style];
    for (const key of Object.keys(style)) {
      if (style[key] !== row.styles[key])
        differences.push(
          item.selector +
            " " +
            key +
            " expected " +
            style[key] +
            ", got " +
            row.styles[key],
        );
    }
    if (item.box.some((n, j) => Math.abs(row.box[j] - n) > tolerance))
      differences.push(
        item.selector + " bounds " + item.box + " vs " + row.box,
      );
    if (item.wraps.length !== row.wraps.length)
      differences.push(
        item.selector +
          " line boxes " +
          item.wraps.length +
          " vs " +
          row.wraps.length,
      );
  }
  for (const key of rows.keys()) failures.push("Unmapped " + key);
  // Computed style strings and rasterization differ between browser engines.
  // Retain every measurement for review against the Chromium regression snapshot.
  if (engine === "chromium") failures.push(...differences);
  return { failures, differences };
}
