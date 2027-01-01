"use client";
import { useRef, useState } from "react";
import { CarouselArrow, Action } from "../Media";
import { Picture } from "./Picture";
import { featurePhotoCrops } from "./photo-crops";
import type { Option, Section } from "./model";

export function StayDishes({
  options,
  section,
  property,
}: {
  options: Option[];
  section: Section;
  property: string;
}) {
  const rail = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState(0);
  const active = options[selected];
  const layered = property === "Safari Lodge" || property === "Eserian";
  function select(index: number) {
    const track = rail.current;
    if (!track) return;
    const i = (index + options.length) % options.length;
    const item = track.children[i] as HTMLElement;
    track.scrollTo({
      left:
        item.offsetLeft - (track.firstElementChild as HTMLElement).offsetLeft,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  function updateSelection() {
    const track = rail.current;
    if (track && track.children.length > 1) {
      const stride =
        (track.children[1] as HTMLElement).offsetLeft -
        (track.children[0] as HTMLElement).offsetLeft;
      if (stride)
        setSelected(
          Math.min(
            options.length - 1,
            Math.max(0, Math.round(track.scrollLeft / stride)),
          ),
        );
    }
  }
  return (
    <div className="food-feature">
      <div className="big-scene depth-track" data-drift-exit={layered ? "panel" : undefined}>
        <Picture
          className={layered ? "drift-art" : "drift-photo"}
          photo={section.photos[0]}
          crops={featurePhotoCrops}
        />
        <div>
          <h2>{section.text[0]}</h2>
        </div>
        {property === "Lobo Lodge" && (
          <small className="art-caption">Artist’s impression</small>
        )}
        {property === "Safari Lodge" && (
          <Picture
            photo={section.photos[1]}
            className="garden-foreground drift-art"
            decorative
          />
        )}
        {property === "Eserian" &&
          section.photos
            .slice(1, 3)
            .map((layer) => (
              <Picture
                key={layer.hash}
                photo={layer}
                className="olduvai-foreground drift-art"
              />
            ))}
      </div>
      <div className="food-slider">
        <div className="dish-copy">
          <h3>{active.text[0]}</h3>
          <p>{active.text[1]}</p>
          <Action
            tone={
              property === "Lamai" ||
              property === "Lobo Lodge" ||
              property === "Lobo Camp"
                ? "dark"
                : "light"
            }
            href="/restaurants"
          >
            {active.text[2]}
          </Action>
          <div className="dish-footer">
            <div className="dish-progress">
              {options.map((dish, i) => (
                <button
                  key={dish.name}
                  type="button"
                  aria-label={"Show " + dish.text[3]}
                  aria-pressed={i === selected}
                  onClick={() => select(i)}
                />
              ))}
            </div>
            <div className="dish-caption">
              <h4>{active.text[3]}</h4>
              <small>{active.text[4]}</small>
            </div>
            <div className="gallery-control">
              <button
                aria-label="Previous dish"
                onClick={() => select(selected - 1)}
              >
                <CarouselArrow previous />
              </button>
              <button
                aria-label="Next dish"
                onClick={() => select(selected + 1)}
              >
                <CarouselArrow />
              </button>
            </div>
          </div>
        </div>
        <div
          className="dish-rail"
          ref={rail}
          onScroll={updateSelection}
          aria-label={"Dishes at " + property}
          tabIndex={0}
        >
          {options.map((dish, i) => (
            <figure key={dish.name}>
              <Picture
                photo={
                  dish.photos.find(
                    (p) => p.image === "Photo: " + dish.text[3],
                  ) ?? dish.photos[i]
                }
                sizes="(max-width:43.75rem) 75vw,57vw"
              />
              <figcaption>
                <h4>{dish.text[3]}</h4>
                <small>{dish.text[4]}</small>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </div>
  );
}
