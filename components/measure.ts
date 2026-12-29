// DOM geometry APIs report CSS pixels, even when layout is authored in rem.
export function rootFontSize() {
  return parseFloat(getComputedStyle(document.documentElement).fontSize);
}

export function measuredRem(pixels: number, root = rootFontSize()) {
  return pixels / root + "rem";
}
