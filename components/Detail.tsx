import type { ReactNode } from "react";
import { Menu } from "./Hero";
import { Footer } from "./Footer";
import { Photo, type PhotoName } from "./Media";
import { canonical } from "@/app/site";
import { pages, type PageName, searchable } from "./routes";

export function Detail({
  id,
  intro,
  booking,
  children,
}: {
  id: PageName;
  intro?: ReactNode;
  booking?: ReactNode;
  children: ReactNode;
}) {
  const [name, description] = pages[id];
  const schema = {
    "@context": "https://schema.org",
    "@type":
      id === "contact"
        ? "ContactPage"
        : id === "our-story"
          ? "AboutPage"
          : "WebPage",
    name,
    description,
    url: canonical + id,
    isPartOf: { "@type": "WebSite", name: "Amani Collection", url: canonical },
  };
  return (
    <div className={"detail page-" + id.split("/").at(-1)}>
      {searchable(id) && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
          }}
        />
      )}
      <a className="skip" href="#content">
        Skip to content
      </a>
      {intro}
      <div className="detail-body">
        <main>{children}</main>
        <Footer detail />
        {booking}
      </div>
    </div>
  );
}
export function Cover({
  title,
  photo,
  cutout,
  mask,
  children,
}: {
  title: string;
  photo?: PhotoName;
  cutout?: PhotoName;
  mask?: boolean;
  children: ReactNode;
}) {
  const scene = photo && (
    <div className="cover-scene drift-art">
      <Photo
        name={photo}
        priority
        sizes={
          photo === "thanks"
            ? "(max-width: 43.75rem) 290vw, 120vw"
            : photo === "balloonSky"
              ? "(max-width: 43.75rem) 100vw, 135vw"
              : "100vw"
        }
      />
    </div>
  );
  return (
    <section
      data-audit-section="cover"
      className="cover ink drift-scene"
      data-drift-exit={Boolean(photo || cutout) || undefined}
    >
      {scene}
      <Menu detail />
      <h1 id="content">{title}</h1>
      {mask && (
        <div className="foreground" aria-hidden>
          {scene}
        </div>
      )}
      {cutout && (
        <>
          <Photo
            name={cutout}
            priority
            className="cutout drift-art"
            sizes="(max-width:43.75rem) 100vw, 56vw"
          />
          <div className="fade" />
        </>
      )}
      <div className="cover-copy">{children}</div>
    </section>
  );
}
export function Picture({
  name,
  alt,
  parallax = false,
}: {
  name: PhotoName;
  alt: string;
  parallax?: boolean;
}) {
  const image = (
    <Photo
      name={name}
      sizes="(max-width:52.5rem) 100vw, 55vw"
      alt={alt}
      className={parallax ? "drift-photo" : undefined}
    />
  );
  return parallax ? (
    <picture className="photo drift-scene route-photo">{image}</picture>
  ) : image;
}
export function SceneCard({
  title,
  text,
  note,
  photo,
}: {
  title: string;
  text: string;
  note?: string;
  photo: PhotoName;
}) {
  return (
    <article className="scene-card ink">
      <Picture name={photo} alt="" />
      <h3>{title}</h3>
      <p>{text}</p>
      {note && <b data-audit-text>{note}</b>}
    </article>
  );
}
