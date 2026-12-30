"use client";
import { useState, useRef } from "react";
import { CarouselArrow, Photo, Action, Tripadvisor } from "./Media";
import { Picture } from "./rebuild/Picture";
const gardenLunch = "763334ffdabc8d99ee7eecb80d68120eee862038";
const reviews = [
  [
    "visit",
    "A guest and staff member in the garden",
    "Unforgettable moments and great stay",
    "Thanks to Mamacita for traditional singing and dancing after dinner- we had the time of our lives.",
    "Tripadvisor guest",
    "October 2025",
  ],
  [
    "coffee",
    "Coffee roasting demonstration on the lawn",
    "I’d come back",
    "The food was spectacular and of course the staff super friendly… You even get to roast the coffee you’ll drink afterwards. We loved it.",
    "Belen O",
    "April 2024, from Spanish",
  ],
  [
    "garden-lunch",
    "Lunch set out on a garden table at Safari Lodge",
    "Great service and very relaxing",
    "The lodge is very relaxing, garden’s beautiful and the food amazing… The staff are wonderfully friendly, fun whilst attentive.",
    "Ed",
    "Tripadvisor review",
  ],
] as const;

export default function Reviews() {
  const [slide, setSlide] = useState(0);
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
        <Action
          tone="dark"
          href="https://www.tripadvisor.com/Hotel_Review-g23352548-d20183642-Reviews-Amani_Safari_Lodge-Olorieni_Arusha_Arusha_Region.html"
        >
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
        {reviews.map(([photo, alt, title, quote, person, date], i) => (
          <article key={photo}>
            <button
              className="depth-track"
              aria-label={"View photo · " + alt}
              onClick={() => {
                setSlide(i);
                modal.current?.showModal();
              }}
            >
              {photo === "garden-lunch" ? (
                <Picture
                  className="photo depth-photo glide-photo"
                  photo={{ hash: gardenLunch, image: alt }}
                  sizes="(max-width:43.75rem) 100vw, 25vw"
                />
              ) : (
                <Photo
                  name={photo}
                  className="depth-photo glide-photo"
                  alt={alt}
                  sizes="(max-width:43.75rem) 100vw, 30vw"
                />
              )}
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
        {reviews[slide][0] === "garden-lunch" ? (
          <Picture
            className="photo"
            photo={{ hash: gardenLunch, image: reviews[slide][1] }}
          />
        ) : (
          <Photo name={reviews[slide][0]} alt={reviews[slide][1]} />
        )}
        <div className="row">
          <button aria-label="Previous photo" onClick={() => move(-1)}>
            <CarouselArrow previous />
          </button>
          <p aria-live="polite">{reviews[slide][1]}</p>
          <button aria-label="Next photo" onClick={() => move(1)}>
            <CarouselArrow />
          </button>
        </div>
      </dialog>
    </section>
  );
}
