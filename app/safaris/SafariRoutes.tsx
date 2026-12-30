"use client";

import { useState } from "react";
import trips from "@/components/rebuild/itineraries.json";
import { TripCards } from "@/components/rebuild/TripCards";
import { ItineraryMap } from "@/components/rebuild/ItineraryMap";
import { whatsApp } from "@/components/content";

const dayRanges: Record<string, [number, number]> = {
  "3 to 5 days": [3, 5],
  "7 to 10 days": [7, 10],
  "12 to 15 days": [12, 15],
};

export function SafariRoutes({
  length,
  month,
  level,
  itinerary,
}: {
  length: string;
  month: string;
  level: string;
  itinerary?: string;
}) {
  const range = dayRanges[length];
  const options = trips.flatMap((trip, i) =>
    !range || (trip.days.length >= range[0] && trip.days.length <= range[1])
      ? [i]
      : [],
  );
  const [route, setRoute] = useState(() => options.find((i) => trips[i].slug === itinerary) ?? options[0]);
  const [day, setDay] = useState(0);
  const trip = trips[route];
  const enquiry = [
    `Could you send me a price for “${trip.name}” (${trip.days.length} days)?`,
    month === "Any time" ? "" : `Travel month: ${month}.`,
    level === "Not sure yet"
      ? "I’m open to either lodge level."
      : `Lodge preference: ${level}.`,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <section
      id="itineraries"
      className="safari-itineraries drift-scene"
      aria-labelledby="safari-routes-heading"
    >
      <div className="safari-routes-intro">
        <h2 id="safari-routes-heading">
          {range
            ? `Safaris from ${range[0]} to ${range[1]} days`
            : "Nine safaris to start from"}
        </h2>
        <p>
          {!range && "From 3 days to 15. "}Open one to see the animals, the
          route and each night on the map. We can change any of them for you.
        </p>
      </div>
      <TripCards
        route={route}
        visibleRoutes={options}
        select={(index) => {
          setRoute(index);
          setDay(0);
        }}
      />
      <ItineraryMap
        route={route}
        day={day}
        onDay={setDay}
        enquiryUrl={whatsApp + "?text=" + encodeURIComponent(enquiry)}
      />
    </section>
  );
}
