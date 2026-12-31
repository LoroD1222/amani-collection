import { HeroSource } from "./HeroSource";
import art from "./hero-art.json";
import photoWidths from "./photo-widths.json";
type Art = (typeof art)[keyof typeof art];
const photos: Record<string, { candidates: number[][] }> = photoWidths;
export function getArt(slug: string): Art {
  return art[slug as keyof typeof art];
}
export function StayArt({
  art,
  front = false,
  alt = "",
}: {
  art: Art;
  front?: boolean;
  alt?: string;
}) {
  const property = front ? "foreground" : "photo";
  const desk = art.desktop[property],
    phone = art.mobile[property];
  if (!desk && !phone) return null;
  const file = (hash: string, width: number) =>
    "/media/collection/" + hash + "-" + width + ".webp";
  return (
    <picture className={front ? "art-cut drift-art" : "art-bg drift-art"}>
      {!front && phone && (
        <HeroSource
          photo={phone}
          media="(max-width:43.75rem)"
          sizes={art.mobile.photoSize}
        />
      )}
      {phone && (
        <source
          media="(max-width:43.75rem)"
          srcSet={(
            photos[phone]?.candidates ?? [
              [480, 480],
              [768, 768],
              [1440, front ? art.mobile.foregroundWidth : 1440],
            ]
          )
            .map(([fileWidth, width]) => file(phone, fileWidth) + " " + width + "w")
            .join(", ")}
          sizes={front ? art.mobile.foregroundSize : art.mobile.photoSize}
        />
      )}
      {!front && desk && <HeroSource photo={desk} sizes="100vw" />}
      <img
        alt={front ? "" : alt}
        src={file(desk || phone, 1440)}
        fetchPriority={front ? "auto" : "high"}
        className={!desk ? "mobile-art" : undefined}
      />
    </picture>
  );
}
