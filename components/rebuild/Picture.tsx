import type { CSSProperties } from "react";
import widths from "./photo-widths.json";
import type { PhotoSlot } from "./model";
type PhotoSize = { width: number; height: number; candidates: number[][] };
const photoSizes: Record<string, PhotoSize> = widths;

export function Picture({
  photo,
  decorative = false,
  priority = false,
  sizes = "100vw",
  autoSizes = true,
  loading = "lazy",
  className = "",
  style,
}: {
  photo?: PhotoSlot;
  decorative?: boolean;
  priority?: boolean;
  sizes?: string;
  autoSizes?: boolean;
  loading?: "eager" | "lazy";
  className?: string;
  style?: CSSProperties;
}) {
  if (!photo) return null;
  const file = "/media/collection/" + photo.hash;
  const image = photoSizes[photo.hash];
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
      width={image?.width ?? 1440}
      height={image?.height ?? 900}
      src={file + "-1440.webp"}
      srcSet={
        image
          ? image.candidates
              .map(
                ([fileWidth, width]) =>
                  file + "-" + fileWidth + ".webp " + width + "w",
              )
              .join(", ")
          : file + "-480.webp 480w, " + file + "-1440.webp 1440w"
      }
      sizes={
        autoSizes && !priority && loading === "lazy" && !sizes.startsWith("auto")
          ? "auto, " + sizes
          : sizes
      }
      loading={priority ? "eager" : loading}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
    />
  );
}
