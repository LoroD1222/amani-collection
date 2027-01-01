"use client";
import { useState, useRef } from "react";
import { CarouselArrow, Photo, Action, Tripadvisor } from "./Media";
import { Picture } from "./rebuild/Picture";
const reviewPhotos = {
  "lodge-garden": "534545c55d684e1d04978da3eaa3882932f06683",
  "garden-lunch": "763334ffdabc8d99ee7eecb80d68120eee862038",
};
const reviews = [
  [
    "lodge-garden",
    "Garden lawn in front of Amani Safari Lodge",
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

function ReviewPhoto({
  name,
  alt,
  thumbnail = false,
}: {
  name: (typeof reviews)[number][0];
  alt: string;
  thumbnail?: boolean;
}) {
  const motion = thumbnail ? "depth-photo glide-photo" : "";
  if (name === "coffee")
    return (
      <Photo
        name={name}
        alt={alt}
        className={motion}
        sizes={thumbnail ? "(max-width:43.75rem) 100vw, 30vw" : undefined}
      />
    );
  return (
    <Picture
      className={thumbnail ? "photo " + motion : "photo"}
      photo={{ hash: reviewPhotos[name], image: alt }}
      sizes={thumbnail ? "(max-width:43.75rem) 100vw, 25vw" : undefined}
    />
  );
}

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
              <ReviewPhoto name={photo} alt={alt} thumbnail />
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
        <ReviewPhoto name={reviews[slide][0]} alt={reviews[slide][1]} />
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
