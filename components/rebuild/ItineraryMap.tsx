import { useEffect, useRef, type CSSProperties } from "react";
import Image from "next/image";
import { CarouselArrow, Action } from "../Media";
import maps from "./route-maps.json";
import itineraries from "./itineraries.json";
import { fullItinerary } from "./TripCards";
import { whatsApp } from "../content";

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
const paths: Record<string, { x: number; y: number; d: string }> = maps.paths;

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
  const selected = map.days[day];
  const stop = trip.days[day];
  function dayPhoto(state: MapState) {
    return state.localPhoto
      ? "/media/itinerary-days/" + state.photo + ".webp"
      : "/media/collection/" + state.photo + "-480.webp";
  }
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
  const terrain = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const area = terrain.current;
    if (!area || area.scrollWidth <= area.clientWidth) return;
    const pin = map.stops[selected.active];
    if (pin)
      area.scrollLeft =
        (area.scrollWidth * pin.x) / 1440 - area.clientWidth / 2;
  }, [map, selected]);
  return (
    <div
      className="route-preview"
      data-route-selected={route}
      data-route-day={day + 1}
      aria-label={trip.name}
    >
      <div className="route-terrain" ref={terrain}>
        <div className="route-map-canvas">
          <span className="terrain-summit">Kilimanjaro</span>
          <svg
            viewBox="0 0 1440 450"
            aria-hidden="true"
            preserveAspectRatio="none"
          >
            {map.legs.map((leg) => {
              const path = paths[leg];
              return (
                <g key={leg} transform={`translate(${path.x} ${path.y})`}>
                  <path className="map-leg" d={path.d} />
                  <g
                    className="day-leg"
                    data-active={selected.legs.includes(leg)}
                  >
                    <path className="day-leg-edge" d={path.d} />
                    <path className="day-leg-color" d={path.d} />
                  </g>
                </g>
              );
            })}
          </svg>
          {Object.entries(map.stops).map(([place, pin]) => {
            const active = selected.active === place;
            const [left, top, width, height] =
              active && pin.selectedBox ? pin.selectedBox : pin.box;
            const dotY = (pin.y - top) / height;
            const coords = {
              "--box-left": (left / 1440) * 100 + "%",
              "--box-top": (top / 450) * 100 + "%",
              "--box-width": (width / 1440) * 100 + "%",
              "--box-height": (height / 450) * 100 + "%",
              "--pin-x": (pin.x / 1440) * 100 + "%",
              "--pin-y": (pin.y / 450) * 100 + "%",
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
                  {pin.label}
                </span>{" "}
                {pin.hint && <small>{pin.hint}</small>}
              </>
            );
            return pin.day ? (
              <button
                key={place}
                type="button"
                className="route-pin"
                data-active={active}
                style={coords}
                aria-label={[pin.label, pin.hint].filter(Boolean).join(" ")}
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
          <Image
            unoptimized
            className="day-photo"
            src={dayPhoto(selected)}
            alt=""
            width="300"
            height="248"
          />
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
              <Image
                unoptimized
                src={dayPhoto(map.days[i])}
                alt=""
                width={286}
                height={176}
              />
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
