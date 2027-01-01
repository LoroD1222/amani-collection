import { Icon } from "../Media";
import { properties, stayUrl } from "../content";
import { Book } from "./StayControls";
import { Picture } from "./Picture";
import { relatedStayCrops } from "./photo-crops";
import type { Section } from "./model";

export function LamaiSeason({ section }: { section: Section }) {
  const [title, copy, season, ...months] = section.text;
  return (
    <>
      <div className="lamai-scene crossing-scene depth-track">
        <Picture photo={section.photos[0]} className="drift-photo" />
        <h2>{title}</h2>
      </div>
      <div className="crossing-season">
        <div>
          <h3>{copy}</h3>
          <p>{season}</p>
        </div>
        <ol aria-label={season}>
          {months.map((m, i) => (
            <li key={m} data-peak={i >= 6 && i <= 9}>
              {m}
            </li>
          ))}
        </ol>
      </div>
    </>
  );
}

export function LamaiSunset({ section }: { section: Section }) {
  const t = section.text;
  return (
    <>
      <div className="lamai-scene sunset-scene depth-track">
        <h2>{t[0]}</h2>
        <Picture photo={section.photos[0]} className="drift-photo" />
      </div>
      <div className="sunset-notes">
        {[1, 3].map((i) => (
          <div key={t[i]}>
            <h3>{t[i]}</h3>
            <p>{t[i + 1]}</p>
          </div>
        ))}
      </div>
    </>
  );
}

export function LamaiFire({ section }: { section: Section }) {
  const [title, copy, action] = section.text;
  return (
    <div className="lamai-scene fire-scene depth-track">
      <Picture photo={section.photos[0]} className="drift-photo" />
      <h2>{title}</h2>
      <div className="fire-booking">
        <p>{copy}</p>
        <Book label={action} />
      </div>
    </div>
  );
}

export function LamaiReviews({ section }: { section: Section }) {
  const [title, intro, ...lines] = section.text;
  return (
    <div className="lamai-reviews">
      <h2>{title}</h2>
      <p>{intro}</p>
      <div
        className="review-cards"
        role="region"
        aria-label="Guest reviews by lodge"
        tabIndex={0}
      >
        {lines
          .filter((_, i) => i % 4 === 0)
          .map((lodge, index) => {
            const [, rating, quote, author] = lines.slice(
              index * 4,
              index * 4 + 4,
            );
            const [name, date] = author.split(", ");
            return (
              <figure key={lodge}>
                <h3>{lodge}</h3>
                <small>
                  <span
                    className="lamai-rating"
                    data-half={rating.startsWith("4.5 ")}
                    aria-hidden="true"
                  >
                    {Array.from({ length: 5 }, (_, i) => <i key={i} />)}
                  </span>
                  {rating}
                </small>
                <blockquote>{quote}</blockquote>
                <figcaption>
                  {name}
                  <span className="author-separator">, </span>
                  <span>{date}</span>
                </figcaption>
              </figure>
            );
          })}
      </div>
    </div>
  );
}

export function RelatedStays({ section }: { section: Section }) {
  const t = section.text;
  return (
    <div className="stay-pad sand">
      <h2>{t[0]}</h2>
      <p>{t[1]}</p>
      <div className="related-grid depth-track">
        {section.photos.map((photo, i) => {
          const [status, location, name, description, amenities, rate] =
            t.slice(2 + i * 6);
          const property = properties.findIndex((p) => p.name === name);
          return (
            <a key={photo.hash} href={stayUrl(property)}>
              <Picture className="drift-photo" photo={photo} crops={relatedStayCrops} />
              <span className="stay-status">{status}</span>
              <span className="stay-arrow" aria-hidden="true">
                <Icon name="open" size={52} />
              </span>
              <div>
                <small>{location}</small>
                <h3>{name}</h3>
                <p>{description}</p>
                <small>{amenities}</small>
                <strong>{rate}</strong>
              </div>
            </a>
          );
        })}
      </div>
    </div>
  );
}
