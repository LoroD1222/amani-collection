import { Action, Tripadvisor } from "../Media";
import { Picture } from "./Picture";
import { featurePhotoCrops } from "./photo-crops";
import type { Section } from "./model";

export function LodgeReviews({
  section,
  eserian,
  safariLodge,
}: {
  section: Section;
  eserian: boolean;
  safariLodge: boolean;
}) {
  const [title, byline] = section.text;
  const [rating, summary, action, ...reviews] = section.text.slice(
    eserian ? 2 : 1,
  );
  return (
    <>
      <div className="farm-review-photo depth-track">
        <Picture
          photo={section.photos[0]}
          className={safariLodge ? "drift-art" : "drift-photo"}
          crops={featurePhotoCrops}
        />
        <div>
          <h2>{title}</h2>
          {eserian && <p>{byline}</p>}
        </div>
        {safariLodge && (
          <Picture
            photo={section.photos[1]}
            decorative
            className="review-foreground drift-art"
          />
        )}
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
          ) : safariLodge ? (
            <span className="lamai-rating" data-half="true" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
              <i />
            </span>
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
              : safariLodge
                ? "https://www.tripadvisor.com/Hotel_Review-g23352548-d20183642-Reviews-Amani_Safari_Lodge-Olorieni_Arusha_Arusha_Region.html#REVIEWS"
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
