"use client";
import { useState } from "react";
import { Picture } from "./Picture";
import { Action } from "../Media";
import years from "./years.json";
import { stayUrl } from "../content";
export function Years() {
  const [i, set] = useState(0);
  const v = years[i];
  return (
    <section data-audit-section="timeline">
      <div className="year-scene">
        <Picture key={v.hash} photo={{ hash: v.hash, image: v.copy }} />
        <h2>{v.name}</h2>
        <Picture
          key={v.foreground}
          className="year-foreground"
          photo={{ hash: v.foreground, image: "" }}
        />
      </div>
      <div className="year-caption">
        <p>{v.copy}</p>
        <Action href={stayUrl([3, 2, 1, 0, 4][i])}>
          {i === 0 ? "See the lodge" : "See the stay"}
        </Action>
      </div>
      <div className="choice-row year-controls">
        {years.map((o, j) => (
          <button key={o.name} aria-pressed={j === i} onClick={() => set(j)}>
            <strong>{o.name}</strong>
            <span>
              {
                [
                  "Safari Lodge",
                  "Farmhouse",
                  "Eserian",
                  "Olduvai and Lamai",
                  "Lobo",
                ][j]
              }
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
