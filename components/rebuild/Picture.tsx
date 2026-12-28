import type { PhotoSlot } from "./model";
export function Picture({
  photo,
  priority = false,
  sizes = "100vw",
  className = "",
}: {
  photo?: PhotoSlot;
  priority?: boolean;
  sizes?: string;
  className?: string;
}) {
  if (!photo) return null;
  const file = "/media/collection/" + photo.hash;
  return (
    <img
      className={"collection-photo " + className}
      alt={photo.image
        .replace(/^(Photo|Picture|Tile): /, "")
        .replace(/^Photo$/, "")}
      width={1440}
      height={900}
      src={file + "-1440.webp"}
      srcSet={file + "-480.webp 480w, " + file + "-1440.webp 1440w"}
      sizes={sizes}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
    />
  );
}
