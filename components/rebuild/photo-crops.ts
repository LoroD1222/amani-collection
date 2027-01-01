import type { PhotoCrop } from "./Picture";

export const roomPhotoCrops: readonly PhotoCrop[] = [
  { media: "(max-width: 43.75rem)", width: "100vw", height: "90vw", scale: 1.18 },
  { width: "100vw", height: "clamp(30rem, 57.64vw, 65rem)", scale: 1.22 },
];

export const relatedStayCrops: readonly PhotoCrop[] = [
  { media: "(max-width: 43.75rem)", width: "80vw", height: "clamp(23rem, 123vw, 36rem)", scale: 1.18 },
  { width: "48vw", height: "min(40vw, 39rem)", scale: 1.22 },
];

export const featurePhotoCrops: readonly PhotoCrop[] = [
  { media: "(max-width: 43.75rem)", width: "100vw", height: "140vw", scale: 1.2 },
  { width: "100vw", height: "min(64vw, 65rem)", scale: 1.25 },
];
