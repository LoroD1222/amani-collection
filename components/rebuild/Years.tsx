"use client";
import { useState } from "react";
import { Picture } from "./Picture";
import { Action } from "../Media";
import years from "./years.json";
import { stayUrl } from "../content";

export function Years() {
  const [selection, setSelected] = useState<number | null>(null);
  const selected = selection ?? 0;
  const year = years[selected];
  const sizes = "(max-width: 760px) 203vw, 100vw";
  return (
    <section
      data-audit-section="timeline"
      data-initial={selection === null}
      aria-label="The years"
    >
      <div className="year-scene drift-scene" data-drift-exit="panel">
        <Picture
          key={year.hash}
          className="drift-art"
          photo={{ hash: year.hash, image: year.place }}
          sizes={sizes}
        />
        <h2 className="drift-title">{year.name}</h2>
        <Picture
          key={year.foreground}
          className="year-foreground drift-art"
          photo={{ hash: year.foreground, image: "" }}
          decorative
          sizes={sizes}
        />
        {year.note && <small className="year-note">{year.note}</small>}
      </div>
      <div className="year-caption">
        <p aria-live="polite">{year.copy}</p>
        <Action tone="light" href={stayUrl(year.stay)}>
          {year.label}
        </Action>
      </div>
      <div
        className="choice-row year-controls"
        role="group"
        aria-label="Choose a year"
      >
        {years.map((item, index) => (
          <button
            key={item.name}
            aria-pressed={index === selected}
            aria-label={item.name + ", " + item.place}
            onClick={() => setSelected(index)}
          >
            <strong>{item.name}</strong>
            <span>{item.place}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
