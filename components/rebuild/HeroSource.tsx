import heroWidths from "./hero-widths.json";

const widths: Record<string, number[]> = heroWidths;

export function HeroSource({
  photo,
  sizes,
  media,
}: {
  photo: string;
  sizes: string;
  media?: string;
}) {
  const candidates = widths[photo];
  if (!candidates) return null;
  return (
    <source
      type="image/avif"
      media={media}
      sizes={sizes}
      srcSet={candidates
        .map((width) => `/media/heroes/${photo}-${width}.avif ${width}w`)
        .join(", ")}
    />
  );
}
