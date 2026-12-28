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
      <div className="big-scene">
        <Picture key={v.hash} photo={{ hash: v.hash, image: v.copy }} />
        <div>
          <h2>{v.name}</h2>
          <p>{v.copy}</p>
          <Action href={stayUrl([3, 2, 1, 0, 4][i])}>See the stay</Action>
        </div>
      </div>
      <div className="choice-row year-controls">
        {years.map((o, j) => (
          <button key={o.name} aria-pressed={j === i} onClick={() => set(j)}>
            {o.name} ·{" "}
            {
              [
                "Safari Lodge",
                "Farmhouse",
                "Eserian",
                "Olduvai and Lamai",
                "Lobo",
              ][j]
            }
          </button>
        ))}
      </div>
    </section>
  );
}
