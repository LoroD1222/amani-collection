"use client";
import { useState } from "react";
import { Icon, Photo } from "./Media";
import { loboCampPhoto, properties, stayUrl } from "./content";
import { useSelection } from "./Selection";
import { Picture } from "./rebuild/Picture";
const pins = [
  [0, 238, 182, 258, 144, "Lamai Camp", "lamai"],
  [4, 300, 294, 322, 270, "Lobo Lodge and Camp", "lobo"],
  [1, 344, 596, 199, 576, "Eserian", "eserian"],
  [3, 706, 675, 556, 608, "Safari Lodge", "lodge"],
  [2, 776, 686, 718, 704, "Farmhouse", ""],
] as const;
// The mobile map uses a separate crop and a single selected property card.
const mobilePins = [
  [41.65, 43.79, 65.65, 28.79, "Lamai"],
  [74.76, 103.6, 98.76, 88.6, "Lobo"],
  [98.26, 264.86, 7.26, 258.86, "Eserian"],
  [291.56, 307.05, 182.56, 259.05, "Safari Lodge"],
  [328.94, 312.92, 283, 332.92, "Farmhouse"],
] as const;
const mobileLabels = [
  ["Serengeti", 50, 140],
  ["Ngorongoro", 104, 200],
  ["Arusha", 282, 224],
  ["Kenya", 236, 40],
  ["Lake Natron", 232, 152],
  ["Lake Manyara", 176, 352],
  ["Lake Eyasi", 22, 356],
] as const;
const point = (x: number, y: number) => ({
  left: x / 3.9 + "%",
  top: y / 4.3 + "%",
});
const itinerary = [2, 3, 1, 4, 5, 0];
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
  const stay = properties[selected];
  function step(delta: number) {
    select(itinerary[(itinerary.indexOf(selected) + delta + 6) % 6]);
  }
  return (
    <section
      id="locations"
      data-audit-section="locations"
      aria-label="Locations"
      className="locations handoff-in"
    >
      <div className="phone-only compact-map">
        <h2 className="depth-layer">Find your way</h2>
        <p>
          Arusha to the Mara, about 500 km by road. Or fly straight in. Tap a
          stay to see the&nbsp;way.
        </p>
        <div className="map-details">
          <div className="map-art">
            <div className="mobile-relief">
              <Photo name="terrain" sizes="75rem" />
              {[
                "parks",
                "lakes",
                "border",
                "roads",
                ...(road ? ["route-" + road] : []),
              ].map((layer) => (
                <div
                  key={layer}
                  className="map-layer"
                  style={{
                    backgroundImage: "url(/media/phone-" + layer + ".svg)",
                  }}
                />
              ))}
            </div>
            {mobileLabels.map(([name, x, y], i) => (
              <span
                data-audit-text
                className={i < 3 ? "major" : ""}
                style={point(x, y)}
                key={name}
              >
                {name}
              </span>
            ))}
            <span className="minor-pin" style={point(23.5, 168)} aria-hidden />
            <span className="credit" data-audit-text>
              © OpenStreetMap contributors. Terrain: SRTM, Mapzen
            </span>
            {mobilePins.map(([x, y, l, t, label], index) => {
              const i = pins[index][0];
              return (
                <button
                  className="mobile-pin"
                  key={label}
                  aria-pressed={current === i}
                  onClick={() => select(i)}
                  style={point(l, t)}
                >
                  <i
                    style={{
                      left: (x - l) / 3.9 + "cqw",
                      top: (y - t) / 3.9 + "cqw",
                    }}
                  />
                  {label}
                </button>
              );
            })}
          </div>
          <div className="mobile-card">
            <a key={stay.id} href={stayUrl(selected)} aria-live="polite">
              <span className="map-image">
                {stay.id === "lobo-camp" ? (
                  <Picture photo={loboCampPhoto} className="photo" sizes="60rem" decorative />
                ) : (
                  <Photo name={stay.photo} sizes="60rem" />
                )}
              </span>
              <h3>{selected === 0 ? "Lamai Luxury Camp" : stay.name}</h3>
              <small>{stay.access}</small>
            </a>
            {[-1, 1].map((d) => (
              <button
                key={d}
                aria-label={d < 0 ? "Previous stay" : "Next stay"}
                onClick={() => step(d)}
              >
                <Icon name={d < 0 ? "phone-previous" : "phone-next"} />
              </button>
            ))}
          </div>
        </div>
      </div>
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
                sizes="3rem"
              />
              {label}
            </button>
          ))}
          <span data-audit-text className="credit">
            Map data © OpenStreetMap contributors. Terrain: SRTM, Mapzen.
          </span>
        </div>
      </div>
      <div className="map-panel depth-layer">
        <h2>Find your way</h2>
        <p>
          Start in Arusha and finish on the Mara, about 500 km by road. Or fly
          straight in.
        </p>
        {itinerary.map((i) => {
          const p = properties[i],
            active = selected === i;
          return (
            <div
              className={"map-stay" + (active ? " selected" : "")}
              key={p.id}
            >
              <button aria-pressed={active} onClick={() => select(i)}>
                {p.id === "lobo-camp" ? (
                  <Picture
                    photo={loboCampPhoto}
                    className="photo"
                    sizes="(min-width: 60.0625rem) 5.833vw, 5.25rem"
                    decorative
                  />
                ) : (
                  <Photo
                    name={i === 1 ? "eserian-list" : p.photo}
                    sizes="(min-width: 60.0625rem) 5.833vw, 5.25rem"
                  />
                )}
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
