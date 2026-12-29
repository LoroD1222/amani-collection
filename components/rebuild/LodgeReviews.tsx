import { Action, Tripadvisor } from "../Media";
import { Picture } from "./Picture";
import type { Section } from "./model";

export function LodgeReviews({
  section,
  eserian,
}: {
  section: Section;
  eserian: boolean;
}) {
  const [title, byline] = section.text;
  const [rating, summary, action, ...reviews] = section.text.slice(
    eserian ? 2 : 1,
  );
  return (
    <>
      <div className="farm-review-photo">
        <Picture photo={section.photos[0]} />
        <div>
          <h2>{title}</h2>
          {eserian && <p>{byline}</p>}
        </div>
      </div>
      <div className="farm-reviews">
        <div className="farm-rating">
          <Tripadvisor />
          {eserian ? (
            <picture className="rating-art">
              <source
                media="(max-width: 43.75rem)"
                srcSet="/media/eserian/rating-mobile.svg"
              />
              <img
                src="/media/eserian/rating.svg"
                width="106"
                height="18"
                alt=""
              />
            </picture>
          ) : (
            <span className="review-circles" aria-hidden="true">
              ●●●●●
            </span>
          )}
          <strong>
            {eserian ? (
              <>
                {rating.split(" ")[0]}
                <span className="rating-scale"> out of 5</span>
              </>
            ) : (
              rating
            )}
          </strong>
          <p>{summary}</p>
        </div>
        <Action
          tone="dark"
          href={
            eserian
              ? "https://www.tripadvisor.com/Hotel_Review-g317085-d28648121-Reviews-Amani_Eserian_Ngorongoro-Ngorongoro_Conservation_Area_Arusha_Region.html#REVIEWS"
              : "https://www.tripadvisor.com/Hotel_Review-g28094353-d28643291-Reviews-Amani_Farm_House_Cottages-Maroroni_Arusha_Region.html#REVIEWS"
          }
        >
          {action}
        </Action>
        <div className="farm-quotes" aria-label="Guest reviews" tabIndex={0}>
          {reviews
            .filter((_, i) => i % 3 === 0)
            .map((quote, i) => (
              <figure key={quote}>
                <blockquote>{quote}</blockquote>
                <figcaption>
                  <strong>{reviews[i * 3 + 1]}</strong>
                  <br />
                  {reviews[i * 3 + 2]}
                </figcaption>
              </figure>
            ))}
        </div>
      </div>
    </>
  );
}
