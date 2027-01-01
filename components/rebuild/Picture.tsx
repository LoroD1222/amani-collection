import type { CSSProperties } from "react";
import widths from "./photo-widths.json";
import type { PhotoSlot } from "./model";
type PhotoSize = {
  width: number;
  height: number;
  candidates: number[][];
  format?: string;
};
const photoSizes: Record<string, PhotoSize> = widths;

export type PhotoCrop = {
  media?: string;
  width: string;
  height: string;
  scale?: number;
};

function photoAsset(photo: PhotoSlot, crops?: readonly PhotoCrop[]) {
  const image = photoSizes[photo.hash];
  const format = image?.format === "avif" ? "avif" : "webp";
  const candidates = image?.candidates ?? [[480, 480], [1440, 1440]];
  const path = (width: number) => `/media/collection/${photo.hash}-${width}.${format}`;
  const fallback = candidates.find(([fileWidth]) => fileWidth === 1440) ?? candidates.at(-1);

  // A cover crop uses the width of the image before its edges are clipped.
  const sizes = image && crops?.map(({ media, width, height, scale = 1 }) => {
    const heightScale = (image.width / image.height * scale).toFixed(3);
    return `${media ? media + " " : ""}max(calc(${width} * ${scale}), calc(${height} * ${heightScale}))`;
  }).join(", ");

  return {
    image,
    sizes,
    src: path(fallback?.[0] ?? 1440),
    srcSet: candidates.map(([fileWidth, width]) => `${path(fileWidth)} ${width}w`).join(", "),
    type: `image/${format}`,
  };
}

export function PictureSource({
  photo,
  media,
  sizes,
  crops,
}: {
  photo?: PhotoSlot;
  media: string;
  sizes?: string;
  crops?: readonly PhotoCrop[];
}) {
  if (!photo) return null;
  const asset = photoAsset(photo, crops);
  return <source media={media} sizes={asset.sizes || sizes} srcSet={asset.srcSet} type={asset.type} />;
}

export function Picture({
  photo,
  decorative = false,
  priority = false,
  sizes = "100vw",
  autoSizes = true,
  loading = "lazy",
  className = "",
  style,
  crops,
}: {
  photo?: PhotoSlot;
  decorative?: boolean;
  priority?: boolean;
  sizes?: string;
  autoSizes?: boolean;
  loading?: "eager" | "lazy";
  className?: string;
  style?: CSSProperties;
  crops?: readonly PhotoCrop[];
}) {
  if (!photo) return null;
  const asset = photoAsset(photo, crops);
  return (
    <img
      className={"collection-photo " + className}
      style={style}
      alt={
        decorative
          ? ""
          : photo.image
              .replace(/^(Photo|Picture|Tile): /, "")
              .replace(/^Photo$/, "")
      }
      width={asset.image?.width ?? 1440}
      height={asset.image?.height ?? 900}
      src={asset.src}
      srcSet={asset.srcSet}
      sizes={
        asset.sizes || (autoSizes && !priority && loading === "lazy" && !sizes.startsWith("auto")
          ? "auto, " + sizes
          : sizes)
      }
      loading={priority ? "eager" : loading}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
    />
  );
}
