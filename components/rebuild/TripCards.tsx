import { RotatingCards } from "../RotatingCards";
import type { CSSProperties } from "react";
import { Action } from "../Media";
import trips from "./itineraries.json";
import { Picture } from "./Picture";

type Trip = (typeof trips)[number];

export function fullItinerary(trip: Trip) {
  return `https://amanisafari.com/${trip.slug}/`;
}

function TripArt({ trip, expanded }: { trip: Trip; expanded: boolean }) {
  const motion = expanded ? "drift-photo" : "";
  const sizes = "(max-width: 760px) 90vw, min(40vw, 42rem)";
  return (
    <>
      <Picture
        className={motion}
        photo={{ hash: trip.photo, image: "" }}
        decorative
        sizes={sizes}
        autoSizes={false}
      />
      <strong className="trip-number" aria-hidden="true">
        {trip.days.length}
      </strong>
      <Picture
        photo={{ hash: trip.cutout, image: "" }}
        decorative
        className={["trip-cutout", motion].filter(Boolean).join(" ")}
        sizes={sizes}
        autoSizes={false}
      />
    </>
  );
}
function TripCopy({ trip }: { trip: Trip }) {
  return (
    <div className="trip-copy">
      <small>{trip.days.length} days</small>
      <h3>{trip.name}</h3>
      <p>{trip.summary}</p>
    </div>
  );
}

export function TripCards({
  route,
  select,
  visibleRoutes,
}: {
  visibleRoutes?: number[];
  route: number;
  select: (index: number) => void;
}) {
  const active = trips[route];
  const routes = visibleRoutes ?? trips.map((_, i) => i);
  return (
    <>
      <RotatingCards
        className="route-cards"
        label="Choose a safari"
        count={routes.length}
        advance={() => select(routes[(routes.indexOf(route) + 1) % routes.length])}
      >
        {trips.map(
          (trip, i) =>
            (!visibleRoutes || visibleRoutes.includes(i)) && (
              <div
                key={trip.id}
                className="trip-card depth-track"
                data-open={i === route}
                style={
                  {
                    "--focus": trip.focus + "%",
                    "--thumb-x": trip.thumbX + "px",
                    "--thumb-y": trip.thumbY + "px",
                  } as CSSProperties
                }
              >
                <TripArt trip={trip} expanded={i === route} />
                <button
                  type="button"
                  data-route-option={i}
                  aria-label={trip.days.length + " days, " + trip.name}
                  aria-pressed={i === route}
                  onClick={() => select(i)}
                >
                  <span className="trip-duration" data-beach={trip.name === "Safari then sand"}>
                    {trip.days.length}
                  </span>
                </button>
                {i === route ? (
                  <>
                    <TripCopy trip={trip} />
                    <Action href={fullItinerary(trip)}>
                      Check the full itinerary
                    </Action>
                  </>
                ) : (
                  <span className="trip-name">{trip.name}</span>
                )}
              </div>
            ),
        )}
      </RotatingCards>
      <div className="mobile-trip-card depth-track">
        <TripArt trip={active} expanded />
        <TripCopy trip={active} />
      </div>
    </>
  );
}
