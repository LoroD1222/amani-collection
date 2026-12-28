"use client";
import { useState } from "react";
import { Menu } from "../Hero";
import { Action } from "../Media";
import { whatsApp } from "../content";
import { Picture } from "./Picture";
import { Overlay } from "./Overlay";
import wall from "./activity-wall.json";
import routes from "./itineraries.json";
import { DishTable } from "./DishTable";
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
        <div className="activity-grid" data-complete={filter === "Everything"}>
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
          <div className="activity-scene">
            <Picture
              photo={photo(
                item === 0
                  ? "187818d82193105c262f3403b45df03d63e9ef65"
                  : current.hash,
                current.name,
              )}
              priority
            />
            <h2>{current.name}</h2>
            {item === 0 && (
              <Picture
                className="scene-foreground"
                photo={photo("b6802994148b11dc9cafc43e8917cea8e9b5e9a6", "")}
              />
            )}
            <div className="activity-switch">
              {[-1, 1].map((delta) => (
                <button
                  key={delta}
                  aria-label={delta < 0 ? "Previous activity" : "Next activity"}
                  onClick={() => {
                    const available = wall.cards
                      .map((card, i) =>
                        options[filter].includes(card.name) ? i : -1,
                      )
                      .filter((i) => i >= 0);
                    setItem(
                      available[
                        (available.indexOf(item!) + delta + available.length) %
                          available.length
                      ],
                    );
                  }}
                >
                  {delta < 0 ? "←" : "→"}
                </button>
              ))}
            </div>
          </div>
          <div className="panel-copy">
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
            <a
              className="itinerary-link"
              href="/activities#itineraries"
              onClick={() => setItem(null)}
            >
              Trips on Amani Safaris <span aria-hidden>→</span>
            </a>
          </div>
        </Overlay>
      )}
    </div>
  );
}
export function Dining() {
  const [location, setLocation] = useState("All locations"),
    [open, setOpen] = useState<number | null>(null);
  const current = open === null ? null : dining.cards[open];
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
        <div
          className="restaurant-grid"
          data-complete={location === "All locations"}
        >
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
      <DishTable openRestaurant={setOpen} />
      <section className="big-scene" data-audit-section="reservations">
        <Picture photo={photo(dining.waiter, "Amani host serving drinks")} />
        <div>
          <h2>Book a table</h2>
          <p>Call or write to us and we’ll keep a table for you.</p>
          <Action href="tel:+255742136679">{dining.times[2]}</Action>
          <a className="reservation-email" href={"mailto:" + dining.times[3]}>
            {dining.times[3]}
          </a>
        </div>
      </section>
      <section
        className="restaurant-hours"
        data-audit-section="opening-times"
        aria-label="Opening times"
      >
        <dl>
          {[4, 6, 8].map((i) => (
            <div key={dining.times[i]}>
              <dt>{dining.times[i]}</dt>
              <dd>{dining.times[i + 1]}</dd>
            </div>
          ))}
        </dl>
      </section>
      {current && (
        <Overlay
          id="restaurant-details"
          title={current.text[2]}
          close={() => setOpen(null)}
        >
          <Picture
            photo={photo(
              open === 0
                ? "964604f767d89f0bc5363d9d3f52c4be339e8325"
                : current.hash,
              current.text[2],
            )}
            priority
          />
          <div className="panel-copy">
            <h2>{current.text[2]}</h2>
            <p>
              {open === 0
                ? "Tanzanian dishes, grilled meat and fresh salads, all freshly made. It’s right on the road between Ngorongoro and the Serengeti, next to the museum."
                : current.text[3]}
            </p>
            <dl className="restaurant-facts">
              {(open === 0
                ? [
                    ["Where", current.text[1]],
                    ["Open", "Every day"],
                    ["Sit down", "Hot lunch"],
                    ["In a hurry", "Lunch box to take with you"],
                  ]
                : [
                    ["Where", current.text[1]],
                    ["Open", current.text[4]],
                    ["Dining", current.text[5]],
                  ]
              ).map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <Action href={whatsApp}>Book a table</Action>
          </div>
        </Overlay>
      )}
    </div>
  );
}
