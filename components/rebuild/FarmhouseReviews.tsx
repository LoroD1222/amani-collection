import { Action, Tripadvisor } from "../Media";
import { Picture } from "./Picture";
import type { Section } from "./model";

export function FarmhouseReviews({ section }: { section: Section }) {
  const [title, rating, summary, action, ...reviews] = section.text;
  return (
    <>
      <div className="farm-review-photo">
        <Picture photo={section.photos[0]} />
        <h2>{title}</h2>
      </div>
      <div className="farm-reviews">
        <div className="farm-rating">
          <Tripadvisor />
          <span className="review-circles" aria-hidden="true">
            ●●●●●
          </span>
          <strong>{rating}</strong>
          <p>{summary}</p>
        </div>
        <Action
          tone="dark"
          href="https://www.tripadvisor.com/Hotel_Review-g28094353-d28643291-Reviews-Amani_Farm_House_Cottages-Maroroni_Arusha_Region.html#REVIEWS"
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
