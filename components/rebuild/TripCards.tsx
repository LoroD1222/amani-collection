import type { CSSProperties } from "react";
import { Action, SafariLogo } from "../Media";
import trips from "./itineraries.json";
import { Picture } from "./Picture";

type Trip = (typeof trips)[number];

export function fullItinerary(trip: Trip) {
  return `https://amanisafari.com/${trip.slug}/`;
}

function TripArt({ trip }: { trip: Trip }) {
  return (
    <>
      <Picture
        photo={{ hash: trip.photo, image: "" }}
        decorative
        sizes="(max-width: 760px) 90vw, 34vw"
      />
      <strong className="trip-number" aria-hidden="true">
        {trip.days.length}
      </strong>
      <Picture
        photo={{ hash: trip.cutout, image: "" }}
        decorative
        className="trip-cutout"
        sizes="(max-width: 760px) 90vw, 34vw"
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
}: {
  route: number;
  select: (index: number) => void;
}) {
  const active = trips[route];
  return (
    <>
      <div className="safari-credit-row">
        <SafariLogo />
        <p>
          Nine trips from Amani Safaris.{" "}
          <span className="desktop-instruction">Open one</span>
          <span className="mobile-instruction">Tap an animal</span> to see the
          route, day by day.
        </p>
        <Action tone="dark" href="https://amanisafari.com/">
          Visit Amani Safaris
        </Action>
      </div>
      <div className="route-cards" role="group" aria-label="Choose a safari">
        {trips.map((trip, i) => (
          <div
            key={trip.id}
            className="trip-card"
            data-open={i === route}
            style={
              {
                "--focus": trip.focus + "%",
                "--thumb-x": trip.thumbX + "px",
                "--thumb-y": trip.thumbY + "px",
              } as CSSProperties
            }
          >
            <TripArt trip={trip} />
            <button
              type="button"
              data-route-option={i}
              aria-label={trip.days.length + " days, " + trip.name}
              aria-pressed={i === route}
              onClick={() => select(i)}
            />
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
        ))}
      </div>
      <div className="mobile-trip-card">
        <TripArt trip={active} />
        <TripCopy trip={active} />
      </div>
    </>
  );
}
