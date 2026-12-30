"use client";
import { useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import { CarouselArrow, Action } from "../Media";
import { useCardRotation } from "../RotatingCards";
import dining from "./dining.json";
import positions from "./dish-positions.json";

const dishes = dining.dishes;
const unit = (value: number | string) => value + "cqw";

export function DishTable({
  openRestaurant,
}: {
  openRestaurant: (index: number) => void;
}) {
  const [{ index, source }, setSelection] = useState<{
    index: number;
    source: "manual" | "auto" | null;
  }>({ index: 0, source: null });
  const table = useRef<HTMLElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const choices = useRef<HTMLDivElement>(null);
  const layout = positions[index];
  const dish = dishes[index];
  function select(next: number, source: "manual" | "auto" = "manual") {
    const i = (next + dishes.length) % dishes.length;
    setSelection({ index: i, source });
    const rail = choices.current;
    const button = rail?.children[i] as HTMLElement | undefined;
    if (rail && button && rail.scrollWidth > rail.clientWidth)
      rail.scrollLeft +=
        button.getBoundingClientRect().left -
        rail.getBoundingClientRect().left -
        (rail.clientWidth - button.offsetWidth) / 2;
  }
  useCardRotation(table, dishes.length, () => {
    if (!touch.current) select(index + 1, "auto");
  }, index);
  return (
    <section
      ref={table}
      id="dishes"
      className="dish-show ink"
      data-audit-section="dishes"
      data-interactive={source !== null}
      aria-label="What’s on the table"
      onKeyDown={(event) => {
        if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
        event.preventDefault();
        const next =
          (index + (event.key === "ArrowRight" ? 1 : -1) + dishes.length) %
          dishes.length;
        select(next);
        if (choices.current?.contains(event.target as Node))
          (choices.current.children[next] as HTMLElement).focus({
            preventScroll: true,
          });
      }}
    >
      <h2 className="dish-heading">What’s on the table</h2>
      <div
        className="choice-row dish-picks"
        ref={choices}
        aria-label="Choose a dish"
        role="group"
      >
        {dishes.map((d, i) => (
          <button
            key={d.name}
            aria-pressed={i === index}
            onClick={() => select(i)}
          >
            {d.name}
          </button>
        ))}
      </div>
      <div
        className="dish-stage drift-scene"
        style={
          {
            "--phone-light": unit(layout.phoneLightY),
            "--phone-shadow": unit(layout.phoneShadowY),
          } as CSSProperties
        }
        onTouchStart={(event) => {
          const p = event.touches[0];
          touch.current = { x: p.clientX, y: p.clientY };
        }}
        onTouchCancel={() => {
          touch.current = null;
        }}
        onTouchEnd={(event) => {
          const start = touch.current;
          touch.current = null;
          if (!start) return;
          const p = event.changedTouches[0],
            dx = p.clientX - start.x;
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(p.clientY - start.y))
            select(index + (dx < 0 ? 1 : -1));
        }}
      >
        <div className="dish-light" aria-hidden="true" />
        <div
          className="dish-shadow"
          aria-hidden="true"
          style={
            {
              "--x": unit(layout.shadow[0]),
              "--y": unit(layout.shadow[1]),
              "--w": unit(layout.shadow[2]),
            } as CSSProperties
          }
        />
        {dishes.map((d, i) => {
          const [x, y, w, opacity] = layout.plates[i];
          const p = positions[i];
          // Place each plate on the nearest side of the selected dish, including at wraparound.
          const half = Math.floor(dishes.length / 2);
          const slot = (i - index + dishes.length + half) % dishes.length - half;
          const style = {
            "--plate-x": unit(x),
            "--plate-y": unit(y),
            "--scale": w / 100,
            "--alpha": opacity,
            "--phone-x": unit(p.phonePlate[0]),
            "--phone-y": unit(p.phonePlate[1]),
            "--phone-scale": p.phonePlate[2] / 100,
            "--slide-x": unit(slot * 92),
            "--slide-y": unit(slot === 0 ? 0 : 12),
            "--slide-scale": slot === 0 ? 1 : .72,
            "--label-x": unit(Math.sign(slot) * 12),
            "--title-x": unit(p.title[0]),
            "--title-y": unit(p.title[1]),
            "--size": `calc(${p.title[2]} * var(--type-cqw))`,
            "--mt-x": unit(p.phoneTitle[0]),
            "--mt-y": unit(p.phoneTitle[1]),
            "--mt-size": `calc(${p.phoneTitle[2]} * var(--type-cqw))`,
          } as CSSProperties;
          return (
            <div
              key={d.name}
              className="dish-layer"
              style={style}
              data-selected={index === i}
            >
              <h3 className="dish-title" aria-hidden={index !== i}>
                <span>{d.name}</span>
                <span>{p.phoneTitle[3]}</span>
              </h3>
              <button
                className="dish-plate"
                aria-label={"Choose " + d.name}
                aria-hidden={opacity === 0 || index === i}
                tabIndex={-1}
                disabled={opacity === 0 || index === i}
                onClick={() => select(i)}
              >
                <Image
                  unoptimized
                  width={1440}
                  height={Math.round(
                    (1440 * p.phonePlate[3]) / p.phonePlate[2],
                  )}
                  src={
                    d.name === "Tanzanian lunch"
                      ? "/media/collection/" + d.hash + "-1440.webp"
                      : "/media/dishes/" +
                        d.name.toLowerCase().replaceAll(" ", "-") +
                        ".webp"
                  }
                  alt=""
                  decoding="async"
                  loading="lazy"
                />
              </button>
            </div>
          );
        })}
      </div>
      <div className="dish-description" aria-live={source === "manual" ? "polite" : "off"}>
        {dishes.map((d, i) => (
          <div key={d.name} aria-hidden={i !== index}>
            <strong>
              {d.location.split(", ")[0]},{" "}
              <span>{d.location.split(", ")[1]}</span>
            </strong>
            <p>{d.copy}</p>
          </div>
        ))}
      </div>
      <div className="dish-navigation">
        <div className="dish-arrows">
          {[-1, 1].map((n) => (
            <button
              key={n}
              aria-label={n < 0 ? "Previous dish" : "Next dish"}
              onClick={() => select(index + n)}
            >
              <CarouselArrow previous={n < 0} />
            </button>
          ))}
        </div>
        <div className="dish-link">
          <Action
            onClick={(e) => {
              e.currentTarget.focus({ preventScroll: true });
              openRestaurant(
                dining.cards.findIndex((c) =>
                  dish.location.startsWith(c.text[2]),
                ),
              );
            }}
          >
            See the restaurant
          </Action>
        </div>
      </div>
    </section>
  );
}
