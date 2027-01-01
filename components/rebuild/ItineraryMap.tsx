import { useEffect, useRef, type CSSProperties } from "react";
import Image from "next/image";
import { CarouselArrow, Action } from "../Media";
import maps from "./route-maps.json";
import phoneMaps from "./phone-itinerary-maps.json";
import itineraries from "./itineraries.json";
import { fullItinerary } from "./TripCards";
import { whatsApp } from "../content";
import { Picture } from "./Picture";

type Pin = {
  x: number;
  y: number;
  label: string;
  hint: string;
  box: number[];
  selectedBox?: number[];
  day: number | null;
};
type MapState = {
  node: string;
  active: string;
  activePin?: { label?: string; box?: number[] };
  legs: string[];
  photo: string;
  localPhoto?: boolean;
};
type RouteMap = {
  legs: string[];
  stops: Record<string, Pin>;
  days: MapState[];
};
const mapsById: Record<string, RouteMap> = maps.routes;
const paths: Record<string, { x: number; y: number; d: string; flight?: boolean }> = maps.paths;
// The phone frames place the terrain, route overlay, and labels independently.
const phoneMapsById: Record<string, {
  height: number;
  terrain: number[];
  paths: number[];
  fadeBottom: number;
  stops: Record<string, number[]>;
  leaders?: Record<string, number[]>;
}> = phoneMaps;

const dayPhotoStyles: Record<string, CSSProperties> = {
  "283f10206093b8825755dbfb476f53a94d247896": { objectPosition: "72% center" },
  "890da6eabd5531b8462a4b483dc9ea3fdaeecbb1": { filter: "saturate(0.91) brightness(1.16)" },
  "545988d01328ff92acc0a031d93a7c4b1146f4f9": { filter: "saturate(0.67) brightness(1.02)" },
  "ac0e5277ccb61447ee76e1f5b6817be6ed228d44": { filter: "saturate(0.48) brightness(1.025)" },
};

function DayPhoto({ state, mobile = false }: { state: MapState; mobile?: boolean }) {
  const className = mobile ? undefined : "day-photo";
  if (state.localPhoto) {
    return (
      <Image
        unoptimized
        className={className}
        src={"/media/itinerary-days/" + state.photo + ".webp"}
        alt=""
        width={mobile ? 286 : 300}
        height={mobile ? 176 : 248}
      />
    );
  }
  return (
    <Picture
      className={className}
      style={dayPhotoStyles[state.photo]}
      photo={{ hash: state.photo, image: "" }}
      crops={mobile
        ? [{ width: "min(73.33vw, 24rem)", height: "min(45.13vw, 15rem)" }]
        : [{ width: "22vw", height: "18vw" }]}
    />
  );
}

export function ItineraryMap({
  route,
  day,
  onDay,
  enquiryUrl,
}: {
  route: number;
  day: number;
  onDay: (index: number) => void;
  enquiryUrl?: string;
}) {
  const trip = itineraries[route];
  const map = mapsById[trip.id];
  const phone = phoneMapsById[trip.id];
  const selected = map.days[day];
  const stop = trip.days[day];
  const [artX, artY, artWidth] = phone.terrain;
  const [pathY, pathHeight] = phone.paths;
  const phoneLayout = {
    "--phone-map-height": phone.height,
    "--phone-art-x": artX,
    "--phone-art-y": artY,
    "--phone-art-width": artWidth,
    "--phone-path-y": pathY,
    "--phone-path-height": pathHeight,
    "--phone-fade-bottom": phone.fadeBottom,
  } as CSSProperties;
  const rail = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const track = rail.current;
    if (!track || !track.clientWidth) return;
    const card = track.children[day] as HTMLElement;
    const first = track.firstElementChild as HTMLElement;
    const target = card.offsetLeft - first.offsetLeft;
    if (Math.abs(track.scrollLeft - target) > card.offsetWidth / 2)
      track.scrollLeft = target;
  }, [route, day]);
  return (
    <div
      className="route-preview"
      data-route-selected={route}
      data-route-day={day + 1}
      aria-label={trip.name}
      style={phoneLayout}
    >
      <div className="route-terrain">
        <div className="route-map-canvas">
          <span className="terrain-summit">Kilimanjaro</span>
          <svg
            className="route-paths"
            viewBox="0 0 1440 450"
            aria-hidden="true"
            preserveAspectRatio="none"
          >
            {map.legs.map((leg) => {
              const path = paths[leg];
              return (
                <path
                  key={leg}
                  className="map-leg"
                  data-flight={path.flight}
                  transform={`translate(${path.x} ${path.y})`}
                  d={path.d}
                />
              );
            })}
            {map.legs.map((leg) => {
              const path = paths[leg];
              return (
                <g key={leg} transform={`translate(${path.x} ${path.y})`}>
                  <g
                    className="day-leg"
                    data-active={selected.legs.includes(leg)}
                    data-flight={path.flight}
                  >
                    <path className="day-leg-edge" d={path.d} />
                    <path className="day-leg-color" d={path.d} />
                  </g>
                </g>
              );
            })}
          </svg>
          {phone.leaders && (
            <svg
              className="phone-map-leaders"
              viewBox={`0 0 390 ${phone.height}`}
              aria-hidden="true"
            >
              {Object.entries(phone.leaders).map(([place, [x1, y1, x2, y2]]) => (
                <line key={place} x1={x1} y1={y1} x2={x2} y2={y2} />
              ))}
            </svg>
          )}
          {Object.entries(map.stops).map(([place, pin]) => {
            const active = selected.active === place;
            const activePin = active ? selected.activePin : undefined;
            const pinLabel = activePin?.label ?? pin.label;
            const hint = active ? `Day ${day + 1}` : pin.hint;
            const [left, top, width, height] =
              activePin?.box ?? (active ? pin.selectedBox ?? pin.box : pin.box);
            const dotY = (pin.y - top) / height;
            const [phoneLabelX, phoneY, phoneDotX, phoneDotY] = phone.stops[place];
            const phoneX = activePin?.label ? Math.max(phoneLabelX, 68) : phoneLabelX;
            const coords = {
              "--box-left": (left / 1440) * 100 + "%",
              "--box-top": (top / 450) * 100 + "%",
              "--box-width": (width / 1440) * 100 + "%",
              "--box-height": (height / 450) * 100 + "%",
              "--phone-label-x": phoneX,
              "--phone-label-y": phoneY,
              "--phone-dot-x": phoneDotX - phoneX,
              "--phone-dot-y": phoneDotY - phoneY,
              "--dot-x": ((pin.x - left) / width) * 100 + "%",
              "--dot-y": dotY * 100 + "%",
              "--stem-top": Math.min(1, dotY) * 100 + "%",
              "--stem-height":
                Math.max(0, dotY > 1 ? dotY - 1 : -dotY) * 100 + "%",
            } as CSSProperties;
            const label = (
              <>
                <span
                  className={
                    pin.label === "Kilimanjaro airport"
                      ? "airport-name"
                      : undefined
                  }
                >
                  {pinLabel}
                </span>{" "}
                {hint && <small>{hint}</small>}
              </>
            );
            return pin.day ? (
              <button
                key={place}
                type="button"
                className="route-pin"
                data-active={active}
                style={coords}
                aria-label={[pinLabel, hint].filter(Boolean).join(" ")}
                aria-pressed={active}
                onClick={() => {
                  if (pin.day && !active) onDay(pin.day - 1);
                }}
              >
                {label}
              </button>
            ) : (
              <span key={place} className="route-pin" style={coords}>
                {label}
              </span>
            );
          })}
        </div>
      </div>
      <div className="route-day-info">
        <article aria-label={"Day " + (day + 1) + " of " + trip.days.length}>
          <DayPhoto state={selected} />
          <div className="day-reading">
            <div
              className="choice-row day-picker"
              aria-label="Choose itinerary day"
            >
              {trip.days.map((_, i) => (
                <button
                  key={i}
                  aria-label={"Day " + (i + 1)}
                  aria-pressed={i === day}
                  onClick={() => onDay(i)}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            <h3>{stop.title}</h3>
            <p>{stop.copy}</p>
            <div className="day-card-foot">
              {stop.night !== stop.direction && <strong>{stop.night}</strong>}
              <div className="day-arrows">
                <button
                  aria-label="Previous day"
                  disabled={day === 0}
                  onClick={() => onDay(day - 1)}
                >
                  <CarouselArrow previous />
                </button>
                <button
                  aria-label="Next day"
                  disabled={day === trip.days.length - 1}
                  onClick={() => onDay(day + 1)}
                >
                  <CarouselArrow />
                </button>
              </div>
            </div>
          </div>
        </article>
        <div
          key={trip.id}
          className="mobile-day-rail"
          ref={rail}
          aria-label="Itinerary days"
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
            event.preventDefault();
            const offset = event.key === "ArrowRight" ? 1 : -1;
            onDay(Math.max(0, Math.min(day + offset, trip.days.length - 1)));
          }}
          onScroll={(event) => {
            const track = event.currentTarget;
            const first = track.children[0] as HTMLElement;
            const second = track.children[1] as HTMLElement;
            const stride = second.offsetLeft - first.offsetLeft;
            if (stride > 0) {
              const index = Math.max(
                0,
                Math.min(
                  trip.days.length - 1,
                  Math.round(track.scrollLeft / stride),
                ),
              );
              if (index !== day) onDay(index);
            }
          }}
        >
          {trip.days.map((reading, i) => (
            <div className="mobile-day" key={i}>
              <DayPhoto state={map.days[i]} mobile />
              <div>
                <small>Day {i + 1}</small>
                <h3>{reading.title}</h3>
                <p>{reading.copy}</p>
                {reading.night !== reading.direction && (
                  <small>{reading.night}</small>
                )}
              </div>
            </div>
          ))}
        </div>
        <div className="route-price">
          {enquiryUrl && <small className="safari-quote-label">Price on request</small>}
          <h3>{stop.direction}</h3>
          <p>{enquiryUrl ? "Shorter, longer or slower?" : "Need it shorter, longer or slower?"} We’ll change it for you.</p>
          <Action href={enquiryUrl ?? whatsApp} chat={!enquiryUrl}>
            Get a price
          </Action>
          <Action tone="light" href={fullItinerary(trip)}>
            Full itinerary
          </Action>
        </div>
      </div>
    </div>
  );
}
