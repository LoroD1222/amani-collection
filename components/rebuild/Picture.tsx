import type { PhotoSlot } from "./model";
export function Picture({
  photo,
  decorative = false,
  priority = false,
  sizes = "100vw",
  loading = "lazy",
  className = "",
}: {
  photo?: PhotoSlot;
  decorative?: boolean;
  priority?: boolean;
  sizes?: string;
  loading?: "eager" | "lazy";
  className?: string;
}) {
  if (!photo) return null;
  const file = "/media/collection/" + photo.hash;
  return (
    <img
      className={"collection-photo " + className}
      alt={
        decorative
          ? ""
          : photo.image
              .replace(/^(Photo|Picture|Tile): /, "")
              .replace(/^Photo$/, "")
      }
      width={1440}
      height={900}
      src={file + "-1440.webp"}
      srcSet={file + "-480.webp 480w, " + file + "-1440.webp 1440w"}
      sizes={sizes}
      loading={priority ? "eager" : loading}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
    />
  );
}
