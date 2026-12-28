"use client";
import { useState } from "react";
import { Menu } from "../Hero";
import { Action } from "../Media";
import { whatsApp } from "../content";
import { Picture } from "./Picture";
import { Overlay } from "./Overlay";
import wall from "./activity-wall.json";
import routes from "./itineraries.json";
import dining from "./dining.json";
const photo = (hash: string, image: string) => ({ hash, image });
const gameFacts = [
  "Ngorongoro, Tarangire, Serengeti",
  "Early morning, or all day",
  "Included at Eserian and Lamai",
  "Every trip",
];
export function Activities() {
  const [filter, setFilter] = useState("Everything"),
    [item, setItem] = useState<number | null>(null),
    [route, setRoute] = useState(0),
    [day, setDay] = useState(0);
  const options: Record<string, string[]> = wall.filters;
  const current = item === null ? null : wall.cards[item],
    journey = routes[route],
    stop = journey.days[day];
  return (
    <div className="catalog-page">
      <Menu detail />
      <section className="catalog-wall" data-audit-section="activities">
        <h1 id="content">Your days in Tanzania</h1>
        <div className="catalog-intro">
          <p>
            Twelve things to do from our lodges. Pick one to see where it is,
            when to go and what it costs.
          </p>
          <Action tone="dark" href="#itineraries">
            See the itineraries
          </Action>
        </div>
        <div className="choice-row">
          {Object.keys(options).map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              aria-pressed={s === filter}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="activity-grid">
          {wall.cards.map(
            (c, i) =>
              options[filter].includes(c.name) && (
                <button
                  key={c.name}
                  onClick={(event) => {
                    event.currentTarget.focus({ preventScroll: true });
                    setItem(i);
                  }}
                  aria-label={"View " + c.name + " details"}
                >
                  <Picture
                    photo={photo(c.hash, c.name)}
                    priority={i === 0}
                    sizes="(max-width:700px) 50vw, 40vw"
                  />
                  <div>
                    <h2>{c.name}</h2>
                    <small>{c.note}</small>
                  </div>
                </button>
              ),
          )}
        </div>
      </section>
      <section
        id="itineraries"
        data-audit-section="itineraries"
        className="stay-pad sand"
      >
        <h2>Safaris from 3 to 15 days</h2>
        <p>
          Nine trips from Amani Safaris. Open one to see the route, day by day.
        </p>
        <div className="route-cards">
          {routes.map((r, i) => (
            <button
              aria-pressed={i === route}
              key={r.id}
              data-route-option={i}
              onClick={() => {
                setRoute(i);
                setDay(0);
              }}
            >
              <Picture photo={photo(r.photo, r.name)} sizes="240px" />
              <strong>{r.days.length}</strong>
              <span>{r.name}</span>
            </button>
          ))}
        </div>
        <div className="route-preview" data-route-selected={route}>
          <h3>{journey.name}</h3>
          <div className="choice-row" aria-label="Choose itinerary day">
            {journey.days.map((_, i) => (
              <button
                aria-pressed={i === day}
                key={i}
                onClick={() => setDay(i)}
              >
                Day {i + 1}
              </button>
            ))}
          </div>
          <article key={route + "-" + day}>
            <h3>{stop.title}</h3>
            <p>{stop.copy}</p>
            <strong>{stop.night}</strong>
          </article>
          <p>{stop.direction}</p>
          <Action href="/plan-your-trip">Get a price</Action>
        </div>
      </section>
      {current && (
        <Overlay
          id="activity-details"
          title={current.name}
          close={() => setItem(null)}
        >
          <Picture photo={photo(current.hash, current.name)} priority />
          <div className="panel-copy">
            <h2>{current.name}</h2>
            <p>
              {item === 0
                ? "You ride in a private 4x4 with a roof that pops up, so everyone gets a clear view. Your guide knows who was seen where this morning."
                : current.note}
            </p>
            {item === 0 && (
              <dl className="fact-grid">
                {gameFacts.map((f, i) => (
                  <div key={f}>
                    <dt>{["Where", "When", "Price", "On these trips"][i]}</dt>
                    <dd>{f}</dd>
                  </div>
                ))}
              </dl>
            )}
            <Action href="/plan-your-trip">Plan your trip</Action>{" "}
            <Action tone="dark" href={whatsApp}>
              Ask about it
            </Action>
          </div>
        </Overlay>
      )}
    </div>
  );
}
export function Dining() {
  const [location, setLocation] = useState("All locations"),
    [open, setOpen] = useState<number | null>(null),
    [dish, setDish] = useState(
      dining.dishes.findIndex((d) => d.name === "Crispy cutlets"),
    );
  const current = open === null ? null : dining.cards[open],
    plate = dining.dishes[dish];
  return (
    <div className="catalog-page">
      <Menu detail />
      <section className="catalog-wall" data-audit-section="restaurants">
        <h1 id="content">Eat well in wild Tanzania</h1>
        <div className="catalog-intro">
          <div className="choice-row">
            {["All locations", "Arusha", "Ngorongoro"].map((s) => (
              <button
                key={s}
                onClick={() => setLocation(s)}
                aria-pressed={location === s}
              >
                {s}
              </button>
            ))}
          </div>
          <p>Three are open to everyone, Eserian is for our guests.</p>
        </div>
        <div className="restaurant-grid">
          {dining.cards.map(
            (c, i) =>
              (location === "All locations" ||
                c.text[1].includes(location)) && (
                <button
                  key={c.hash}
                  id={["olduvai", "safari-lodge", "farmhouse", "eserian"][i]}
                  onClick={(event) => {
                    event.currentTarget.focus({ preventScroll: true });
                    setOpen(i);
                  }}
                  aria-label={"View " + c.text[2] + " details"}
                >
                  <Picture
                    sizes="(max-width:700px) 100vw, 55vw"
                    photo={photo(c.hash, c.text[2])}
                    priority={i === 0}
                  />
                  <small>{c.text[0]}</small>
                  <div>
                    <p>{c.text[1]}</p>
                    <h2>{c.text[2]}</h2>
                    <p>{c.text[3]}</p>
                    <small>{c.text[4]}</small>
                    <b>{c.text[5]}</b>
                  </div>
                </button>
              ),
          )}
        </div>
      </section>
      <section className="dish-show ink" data-audit-section="dishes">
        <div className="catalog-intro">
          <h3>What’s on the table</h3>
          <div className="choice-row">
            {dining.dishes.map((d, i) => (
              <button
                key={d.name}
                aria-pressed={dish === i}
                onClick={() => setDish(i)}
              >
                {d.name}
              </button>
            ))}
          </div>
        </div>
        <h2>{plate.name}</h2>
        <Picture
          key={dish}
          photo={photo(plate.hash, plate.name)}
          sizes="65vw"
        />
        <p>{plate.copy}</p>
        <strong>{plate.location}</strong>
        <div className="gallery-control">
          <button
            onClick={() =>
              setOpen(
                plate.location.startsWith("Safari")
                  ? 1
                  : plate.location.startsWith("Farmhouse")
                    ? 2
                    : 0,
              )
            }
          >
            See the restaurant
          </button>
          <button
            aria-label="Previous dish"
            onClick={() => setDish((dish + 4) % 5)}
          >
            ←
          </button>
          <button
            aria-label="Next dish"
            onClick={() => setDish((dish + 1) % 5)}
          >
            →
          </button>
        </div>
      </section>
      <section className="big-scene" data-audit-section="reservations">
        <Picture photo={photo(dining.waiter, "Amani host serving drinks")} />
        <div>
          <h2>Book a table</h2>
          <p>Call or write to us and we’ll keep a table for you.</p>
          <Action href="tel:+255742136679">Call +255 742 136 679</Action>
        </div>
      </section>
      {current && (
        <Overlay
          id="restaurant-details"
          title={current.text[2]}
          close={() => setOpen(null)}
        >
          <Picture photo={photo(current.hash, current.text[2])} priority />
          <div className="panel-copy">
            <h2>{current.text[2]}</h2>
            <p>{current.text[3]}</p>
            <p>{current.text[1]}</p>
            <p>{current.text[4]}</p>
            <p>{current.text[5]}</p>
            <Action href={whatsApp}>Book a table</Action>
          </div>
        </Overlay>
      )}
    </div>
  );
}
