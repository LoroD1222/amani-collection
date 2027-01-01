"use client";
import { useState, useRef } from "react";
import { CarouselArrow, Photo, Action, Tripadvisor } from "./Media";
const tripadvisorUrl =
  "https://www.tripadvisor.com/Hotel_Review-g23352548-d20183642-Reviews-Amani_Safari_Lodge-Olorieni_Arusha_Arusha_Region.html";
const reviews = [
  {
    photo: "review-safari-bar",
    alt: "An Amani Safari Lodge team member at the bar with guests",
    position: "center 36%",
    photoCredit: "Becky B",
    title: "Unforgettable moments and great stay",
    quote: "Thanks to Mamacita for traditional singing and dancing after dinner- we had the time of our lives.",
    person: "Tripadvisor guest",
    date: "October 2025",
  },
  {
    photo: "review-coffee-tour",
    alt: "A guide showing guests a coffee plant at Amani Safari Lodge",
    position: "62% 31%",
    photoCredit: "Belen O",
    title: "I’d come back",
    quote: "The food was spectacular and of course the staff super friendly… You even get to roast the coffee you’ll drink afterwards. We loved it.",
    person: "Belen O",
    date: "April 2024, from Spanish",
  },
  {
    photo: "review-garden-group",
    alt: "Four people standing together in the Amani Safari Lodge garden",
    position: "center 50%",
    photoCredit: "Ed",
    title: "Great service and very relaxing",
    quote: "The lodge is very relaxing, garden’s beautiful and the food amazing… The staff are wonderfully friendly, fun whilst attentive.",
    person: "Ed",
    date: "Tripadvisor review",
  },
] as const;

export default function Reviews() {
  const [slide, setSlide] = useState(0);
  const current = reviews[slide];
  const modal = useRef<HTMLDialogElement>(null);
  function move(by: number) {
    setSlide((i) => (i + by + reviews.length) % reviews.length);
  }
  return (
    <section
      id="reviews"
      data-audit-section="reviews"
      className="reviews padded handoff-out"
    >
      <div className="row">
        <div>
          <h2 className="section-arrival">After staying with us</h2>
          <div className="score">
            <Tripadvisor />
            <span className="rating half" aria-hidden="true">
              {Array.from({ length: 5 }, (_, i) => (
                <i key={i} />
              ))}
            </span>
            <b aria-label="4.5 out of 5">
              4.5<span className="wide-only"> out of 5</span>
            </b>
            <p>Amani Safari Lodge</p>
          </div>
        </div>
        <Action tone="dark" href={tripadvisorUrl}>
          Read all the reviews
        </Action>
      </div>
      <div className="review-grid">
        <figure className="depth-track">
          <Photo
            name="guests"
            className="wide-only depth-photo glide-photo"
            sizes="(max-width:47.5rem) 100vw, 48vw"
            alt="A guest with a member of the Amani team"
          />
          <Photo
            name="guests-mobile"
            className="phone-only depth-photo glide-photo"
            alt="A guest with a member of the Amani team"
            sizes="31.625rem"
          />
          <blockquote>“Staff gave us a superb experience!!!”</blockquote>
          <p>
            “Even hand-washed our (group of 14) shoes after a few muddy days.”
          </p>
          <figcaption>
            Tripadvisor guest<small>Travelled in a group of 14</small>
          </figcaption>
        </figure>
        {reviews.map(({ photo, alt, position, title, quote, person, date }, i) => (
          <article key={photo}>
            <button
              className="depth-track"
              aria-label={"View photo · " + alt}
              onClick={() => {
                setSlide(i);
                modal.current?.showModal();
              }}
            >
              <Photo
                name={photo}
                alt={alt}
                className="depth-photo glide-photo"
                sizes="(max-width:43.75rem) 18rem, 20vw"
                style={{ objectPosition: position }}
              />
            </button>
            <div>
              <Tripadvisor />
              <h3>{title}</h3>
              <p>{quote}</p>
              <p>
                {person}
                <small>{date}</small>
              </p>
            </div>
          </article>
        ))}
      </div>
      <dialog
        ref={modal}
        className="gallery"
        aria-label="Photo gallery"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") move(1);
          if (e.key === "ArrowLeft") move(-1);
        }}
      >
        <button
          className="close"
          aria-label="Close gallery"
          onClick={() => modal.current?.close()}
        >
          ×
        </button>
        <Photo name={current.photo} alt={current.alt} sizes="min(49dvh, 95vw)" />
        <div className="row">
          <button aria-label="Previous photo" onClick={() => move(-1)}>
            <CarouselArrow previous />
          </button>
          <p className="review-photo-caption" aria-live="polite">
            {current.alt}
            <small>
              Photo by {current.photoCredit} on <a href={tripadvisorUrl}>Tripadvisor</a>
            </small>
          </p>
          <button aria-label="Next photo" onClick={() => move(1)}>
            <CarouselArrow />
          </button>
        </div>
      </dialog>
    </section>
  );
}
