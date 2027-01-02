import { Photo, Icon } from "./Media";
import { stayUrl, whatsApp } from "./content";
import { Action } from "./Media";
import type { ReactNode } from "react";
const labels = [
  ["Serengeti", 16, 494],
  ["Ngorongoro", 300, 474],
  ["Arusha", 600, 546],
  ["Lake Natron", 576, 384],
  ["Lake Eyasi", 208, 812],
  ["Lake Manyara", 512, 756],
  ["Kenya", 560, 170],
  ["Tanzania", 60, 700],
  ["Mount Meru", 756, 614],
  ["Crater", 428, 612],
  ["Seronera", 128, 404],
] as const;
const pins = [
  ["Lamai Camp", "pinLamai", 258, 144, 229, 173, 0],
  ["Lobo Lodge and Camp", "pinLobo", 322, 270, 291, 285, 4],
  ["Eserian", "pinEserian", 199, 576, 335, 587, 1],
  ["Safari Lodge", "pinLodge", 556, 608, 697, 666, 3],
  ["Farmhouse", "pinFarm", 718, 704, 767, 677, 2],
] as const;
const at = (x: number, y: number) => ({
  left: x / 14.4 + "%",
  top: y / 8.6 + "%",
});
export function RouteMap({
  children,
  stop = 1,
}: {
  children?: ReactNode;
  stop?: number;
}) {
  const route = !!children;
  return (
    <section data-audit-section="map" className="detail-map">
      <div
        className="route-window"
        tabIndex={0}
        role="region"
        aria-label="Northern Tanzania map. Scroll to explore."
      >
        <div className="route-landscape">
          <Photo
            name="terrain"
            alt="Northern Tanzania, from Arusha to Ngorongoro and the Serengeti"
          />
          {[
            "Parks",
            "Lakes",
            "Border",
            "RoadRouteWhole",
            ...(stop === 1
              ? ["RoadToEserianNgorongoro"]
              : stop === 0
                ? ["RoadToAmaniLamaiLuxuryCamp"]
                : []),
          ].map((layer) => (
            <Icon key={layer} name={"sub-" + layer} size={1440} />
          ))}
          {labels.map(([name, x, y], i) => (
            <span
              data-audit-text
              key={name}
              className={i < 3 ? "park-name" : "place-name"}
              style={at(x, y)}
            >
              {name}
            </span>
          ))}
          <span style={at(197, 407)}>
            <Icon name="sub-Pin" size={14} />
          </span>
          {pins.map(([name, photo, x, y, px, py, i]) => (
            <div className="locator" key={name}>
              {(stop === i || (i === 4 && stop === 5)) && (
                <span style={at(px - 17, py - 17)}>
                  <Icon name="sub-PinHalo" size={52} />
                </span>
              )}
              <span style={at(px - 3, py - 3)}>
                <Icon name="sub-Pin1" size={24} />
              </span>
              <div className="map-place-links" style={at(x, y)}>
                {i === 4 ? (
                  <span className={"map-place-badge" + (stop === 4 || stop === 5 ? " selected-place" : "")}>
                    <Photo name={photo} sizes="2.375rem" />
                    <span>
                      <a href={stayUrl(4)} aria-label="Lobo Luxury Lodge">Lobo Lodge</a>
                      {" and "}
                      <a href={stayUrl(5)} aria-label="Lobo Luxury Camp">Camp</a>
                    </span>
                  </span>
                ) : (
                  <a href={stayUrl(i)} className={"map-place-badge" + (stop === i ? " selected-place" : "")}>
                    <Photo name={photo} sizes="2.375rem" />
                    {name}
                  </a>
                )}
              </div>
            </div>
          ))}
          <small>
            Map data © OpenStreetMap contributors. Terrain: SRTM, Mapzen.
          </small>
        </div>
      </div>
      <div className="directions">
        <h2>{route ? "Your route" : "How to get here"}</h2>
        {children || (
          <>
            <div>
              <h3>By road from Arusha</h3>
              <p>
                The orange line is the way. We can drive you the whole route.
              </p>
            </div>
            <div>
              <h3>On to the Serengeti</h3>
              <p>
                Eserian sits between Arusha and the plains, so it’s an easy stop
                in the middle.
              </p>
            </div>
            <div>
              <h3>Lunch on the way</h3>
              <p>
                Our Olduvai restaurant serves a hot meal on the same road, every
                day.
              </p>
            </div>
            <Action href={whatsApp} tone="dark" chat>
              Ask about transfers
            </Action>
          </>
        )}
      </div>
    </section>
  );
}
