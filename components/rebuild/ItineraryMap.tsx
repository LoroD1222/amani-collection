import { useEffect, useRef, type CSSProperties } from "react";
import Image from "next/image";
import { CarouselArrow, Action } from "../Media";
import maps from "./route-maps.json";
import itineraries from "./itineraries.json";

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
}: {
  route: number;
  day: number;
  onDay: (index: number) => void;
}) {
  const trip = itineraries[route];
  const map = mapsById[trip.id];
  const selected = map.days[day];
  const stop = trip.days[day];
  const photo = selected.localPhoto
    ? "/media/itinerary-days/" + selected.photo + ".webp"
    : "/media/collection/" + selected.photo + "-480.webp";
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
              left: (left / 1440) * 100 + "%",
              top: (top / 450) * 100 + "%",
              width: (width / 1440) * 100 + "%",
              height: (height / 450) * 100 + "%",
              "--dot-x": ((pin.x - left) / width) * 100 + "%",
              "--dot-y": dotY * 100 + "%",
              "--stem-top": Math.min(1, dotY) * 100 + "%",
              "--stem-height":
                Math.max(0, dotY > 1 ? dotY - 1 : -dotY) * 100 + "%",
            } as CSSProperties;
            const label = (
              <>
                {pin.label} {pin.hint && <small>{pin.hint}</small>}
              </>
            );
            return pin.day ? (
              <button
                key={place}
                type="button"
                className="route-pin"
                data-active={active}
                style={coords}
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
            src={photo}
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
        </article>
        <div className="route-price">
          <h3>{stop.direction}</h3>
          <p>Need it shorter, longer or slower? We’ll change it for you.</p>
          <Action href="/plan-your-trip">Get a price</Action>
        </div>
      </div>
    </div>
  );
}
