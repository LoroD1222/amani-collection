"use client";
import { useState } from "react";
import { Icon, Photo } from "./Media";
import { properties, stayUrl } from "./content";
import { useSelection } from "./Selection";
const pins = [
  [0, 238, 182, 258, 144, "Lamai Camp", "lamai"],
  [4, 300, 294, 322, 270, "Lobo Lodge and Camp", "lobo"],
  [1, 344, 596, 199, 576, "Eserian", "eserian"],
  [3, 706, 675, 556, 608, "Safari Lodge", "lodge"],
  [2, 776, 686, 718, 704, "Farmhouse", ""],
] as const;
const labels = [
  ["Serengeti", 16, 494],
  ["Ngorongoro", 300, 474],
  ["Arusha", 600, 546],
  ["Lake Natron", 576, 384],
  ["Lake Eyasi", 208, 812],
  ["Lake Manyara", 512, 756],
  ["Tarangire", 622, 880],
  ["Kenya", 560, 170],
  ["Tanzania", 60, 700],
  ["Mount Meru", 756, 614],
  ["Crater", 428, 612],
  ["Seronera", 128, 404],
  ["50 km", 160, 858],
] as const;
const place = (x: number, y: number) => ({
  left: x / 14.4 + "%",
  top: y / 9.24 + "%",
});
export default function Locations() {
  const [selected, setSelected] = useState(0);
  const { choose } = useSelection();
  function select(i: number) {
    setSelected(i);
    choose(properties[i].name);
  }
  const current = selected === 5 ? 4 : selected;
  const road = pins.find((p) => p[0] === current)?.[6];
  return (
    <section
      id="locations"
      data-audit-section="locations"
      aria-label="Locations"
      className="locations"
    >
      <div className="map-window">
        <div className="terrain">
          <Photo name="terrain" />
          {[
            "parks",
            "lakes",
            "border",
            "roads",
            ...(road ? ["route-" + road] : []),
            "scale",
          ].map((layer) => (
            <div
              key={layer}
              className="map-layer"
              style={{ backgroundImage: "url(/media/" + layer + ".svg)" }}
            />
          ))}
          {labels.map(([name, x, y], i) => (
            <span
              className={i < 3 ? "major" : ""}
              data-audit-text
              key={name}
              style={place(x, y)}
            >
              {name}
            </span>
          ))}
          <span className="minor-pin" style={place(204, 414)} />
          {pins.map(([i, x, y, l, t, label]) => (
            <button
              key={i}
              className="pin"
              aria-pressed={current === i}
              onClick={() => select(i)}
              style={place(l, t)}
            >
              <span
                className="pin-point"
                style={{
                  left: (x - l) / 14.4 + "cqw",
                  top: (y - t) / 14.4 + "cqw",
                }}
              />
              <Photo
                name={i === 1 ? "eserian-pin" : properties[i].photo}
                sizes="48px"
              />
              {label}
            </button>
          ))}
          <span data-audit-text className="credit">
            Map data © OpenStreetMap contributors. Terrain: SRTM, Mapzen.
          </span>
        </div>
      </div>
      <div className="map-panel">
        <h2>Find your way</h2>
        <p>
          Start in Arusha and finish on the Mara, about 500 km by road. Or fly
          straight in.
        </p>
        {[2, 3, 1, 4, 5, 0].map((i) => {
          const p = properties[i],
            active = selected === i;
          return (
            <div
              className={"map-stay" + (active ? " selected" : "")}
              key={p.id}
            >
              <button aria-pressed={active} onClick={() => select(i)}>
                <Photo name={i === 1 ? "eserian-list" : p.photo} sizes="84px" />
                <span>
                  {i === 0 ? "Lamai Luxury Camp" : p.name}
                  <small>{p.access}</small>
                </span>
                {!active && (
                  <i>
                    <Icon name="map-arrow" />
                  </i>
                )}
              </button>
              {active && (
                <a href={stayUrl(i)} aria-label={"Open " + p.name}>
                  <Icon name="map-selected" />
                </a>
              )}
            </div>
          );
        })}
        <span role="status" className="sr-only">
          {properties[selected].name} · {properties[selected].access}
        </span>
      </div>
    </section>
  );
}
