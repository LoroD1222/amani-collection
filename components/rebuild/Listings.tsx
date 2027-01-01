"use client";
import { useRef, useState, useSyncExternalStore } from "react";
import { Menu } from "../Hero";
import { CarouselArrow, Action, Icon, Photo, SafariLogo } from "../Media";
import { whatsApp } from "../content";
import { Picture, PictureSource, type PhotoCrop } from "./Picture";
import { Overlay } from "./Overlay";
import wall from "./activity-wall.json";
import { TripCards } from "./TripCards";
import { ItineraryMap } from "./ItineraryMap";
import { DishTable } from "./DishTable";
import dining from "./dining.json";
const photo = (hash: string, image: string) => ({ hash, image });
const diningSlugs = ["olduvai", "safari-lodge", "farmhouse", "eserian"];
const diningWideLayout = "(min-width: 47.5625rem)";
const restaurantCrops: readonly PhotoCrop[] = [
  { media: "(max-width: 47.5rem)", width: "94vw", height: "clamp(22.5rem, 110.26vw, 33.75rem)", scale: 1.06 },
  { width: "66vw", height: "46vw", scale: 1.06 },
];

function subscribeDiningLayout(notify: () => void) {
  const query = matchMedia(diningWideLayout);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}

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
  const current = item === null ? null : wall.cards[item];
  const drawerContent = useRef<HTMLDivElement>(null);
  const available = wall.cards.flatMap((card, index) =>
    options[filter].includes(card.name) ? [index] : [],
  );

  function switchActivity(delta: number) {
    if (item === null) return;
    const next = (available.indexOf(item) + delta + available.length) % available.length;
    setItem(available[next]);
    drawerContent.current?.scrollTo({ top: 0, behavior: "instant" });
  }
  return (
    <div className="catalog-page">
      <Menu detail />
      <section className="catalog-wall drift-scene" data-audit-section="activities">
        <h1 id="content">
          Your days <span>in Tanzania</span>
        </h1>
        <div className="catalog-intro">
          <p>
            Explore what you can do from our lodges, from early game drives to
            slow afternoons by the pool.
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
                  className="depth-track"
                  data-activity={i}
                  key={c.name}
                  aria-haspopup="dialog"
                  onClick={(event) => {
                    event.currentTarget.focus({ preventScroll: true });
                    setItem(i);
                  }}
                >
                  <picture>
                    <PictureSource
                      media="(max-width: 47.5rem)"
                      photo={photo(c.hash, "")}
                      crops={[
                        filter === "Everything" && i % 3 === 0
                          ? { width: "94vw", height: "67.69vw", scale: 1.22 }
                          : { width: "48vw", height: "59.49vw", scale: 1.18 },
                      ]}
                    />
                    <Picture
                      className="drift-photo"
                      photo={photo(c.hash, "")}
                      priority={i === 0}
                      sizes={i === 0 ? "max(55vw, 53rem)" : "40vw"}
                    />
                  </picture>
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
        className="stay-pad sand safari-itineraries drift-scene"
      >
        <h2>
          Safaris from <span>3 to 15 days</span>
        </h2>
        <div className="safari-credit-row">
          <SafariLogo />
          <p>
            Nine trips from Amani Safaris.{" "}
            <span className="desktop-instruction">Open one</span>
            <span className="mobile-instruction">Pick a trip</span> to see the
            route, day by day.
          </p>
          <Action tone="dark" href="/safaris">
            Visit Amani Safaris
          </Action>
        </div>
        <h3 className="duration-heading">How many days?</h3>
        <TripCards
          route={route}
          select={(index) => {
            setRoute(index);
            setDay(0);
          }}
        />
        <ItineraryMap route={route} day={day} onDay={setDay} />
      </section>
      {current && (
        <Overlay
          id="activity-details"
          title={current.name}
          close={() => setItem(null)}
        >
          <div className="activity-switch">
            {[-1, 1].map((delta) => (
              <button
                key={delta}
                type="button"
                aria-label={delta < 0 ? "Previous activity" : "Next activity"}
                onClick={() => switchActivity(delta)}
              >
                <CarouselArrow previous={delta < 0} />
              </button>
            ))}
          </div>
          <div className="activity-panel-content" ref={drawerContent}>
            <div className="activity-scene" data-layered={item === 0 || undefined}>
              <Picture
                photo={photo(
                  item === 0
                    ? "187818d82193105c262f3403b45df03d63e9ef65"
                    : current.hash,
                  current.alt ?? "",
                )}
                sizes="(max-width: 37.5rem) 100vw, 37.5rem"
                style={item === 2 ? { objectPosition: "center 72%" } : undefined}
                priority
              />
              <h2 aria-live="polite">{current.name}</h2>
              {item === 0 && (
                <Picture
                  className="scene-foreground"
                  photo={photo("b6802994148b11dc9cafc43e8917cea8e9b5e9a6", "")}
                  sizes="(max-width: 37.5rem) 100vw, 37.5rem"
                  loading="eager"
                />
              )}
            </div>
            <div className="panel-copy">
              <p>{current.description}</p>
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
              {item !== 0 && <p><strong>{current.note}</strong></p>}
              <Action href="/plan-your-trip">Plan your trip</Action>{" "}
              <Action tone="dark" href={whatsApp} chat target="_blank">
                Ask about it
              </Action>
              <a className="itinerary-link" href="/safaris#itineraries">
                <SafariLogo />
                <span className="wide-trip-link">See the trips on the Amani Safaris site</span>
                <span className="mobile-trip-link">See the trips</span>
                <CarouselArrow />
              </a>
            </div>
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
  const wide = useSyncExternalStore(
    subscribeDiningLayout,
    () => matchMedia(diningWideLayout).matches,
    () => false,
  );
  const order = wide ? [0, 1, 3, 2] : [0, 1, 2, 3];
  return (
    <div className="catalog-page">
      <Menu detail />
      <section className="catalog-wall drift-scene" data-audit-section="restaurants">
        <h1 id="content">
          Eat well in <span>wild Tanzania</span>
        </h1>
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
          {order
            .filter((i) => location === "All locations" || dining.cards[i].text[1].includes(location))
            .map((i) => {
              const c = dining.cards[i];
              const slug = diningSlugs[i];
              return (
                <button
                  className="depth-track"
                  key={slug}
                  id={slug}
                  onClick={(event) => {
                    event.currentTarget.focus({ preventScroll: true });
                    setOpen(i);
                  }}
                >
                  <Picture
                    crops={restaurantCrops}
                    className="drift-photo"
                    photo={photo(c.hash, "")}
                    priority={i === 0}
                  />
                  <small>{c.text[0]}</small>
                  <Icon name="open" size={52} />
                  <div className="restaurant-card-copy">
                    <p>{c.text[1]}</p>
                    <h2>{c.text[2]}</h2>
                    <p>{c.text[3]}</p>
                    <small>{c.text[4]}</small>
                    <b>{c.text[5]}</b>
                  </div>
                </button>
              );
            })}
        </div>
      </section>
      <DishTable openRestaurant={setOpen} />
      <div className="dining-reservations">
        <section
          className="reservations-picture drift-scene"
          data-drift-exit="panel"
          data-audit-section="reservations"
        >
          <Photo className="reservation-field drift-art" name="reservations/field" />
          <h2>
            Book a<br />
            table
          </h2>
          <Photo
            className="reservation-waiter drift-art"
            name="reservations/waiter"
            alt="Amani host serving drinks"
            sizes="(max-width:43.75rem) 100vw, 49vw"
          />
        </section>
        <section
          className="restaurant-hours"
          data-audit-section="opening-times"
          aria-label="Opening times and reservations"
        >
          <div className="table-contact">
            <p>Call or write to us and we’ll keep a table for you.</p>
            <Action href="tel:+255742136679">{dining.times[2]}</Action>
            <Action
              tone="dark"
              href={
                "mailto:" + dining.times[3] + "?subject=Table%20reservation"
              }
            >
              <b className="reservation-address">{dining.times[3]}</b>
              <b className="reservation-email-label">Email reservations</b>
            </Action>
          </div>
          <dl>
            {[4, 6, 8].map((i) => (
              <div key={dining.times[i]}>
                <dt>{dining.times[i]}</dt>
                <dd>{dining.times[i + 1]}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
      {current && (
        <Overlay
          id="restaurant-details"
          title={current.text[2]}
          close={() => setOpen(null)}
        >
          <picture className="restaurant-dialog-photo">
            {open === 0 && (
              <source media="(max-width: 43.75rem)" srcSet="/media/olduvai-dialog-mobile.webp" />
            )}
            <Picture
              photo={photo(
                open === 0
                  ? "964604f767d89f0bc5363d9d3f52c4be339e8325"
                  : current.hash,
                current.text[2],
              )}
              priority
            />
          </picture>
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
            <Action href={whatsApp} chat>Book a table</Action>
          </div>
        </Overlay>
      )}
    </div>
  );
}
