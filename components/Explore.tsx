"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Action, Icon, Photo, SafariLogo } from "./Media";
import {
  activities,
  properties,
  regions,
  rooms,
  safaris,
  stayUrl,
  whatsApp,
} from "./content";
import { PlanLink, useSelection } from "./Selection";
import { Picture } from "./rebuild/Picture";
import questions from "./questions.json";

const filters = ["All locations", ...regions];
const tilePhotos = [
  {
    hash: "17c110bf399fbab0d23a6ff7244e9422613255c7",
    image: "Canvas tent at Amani Lamai Luxury Camp",
  },
  {
    hash: "95f025d7c15938e826fdc71f2cf210179c73cbbb",
    image: "Eserian lodge among the trees",
  },
  {
    hash: "8ffac17e0c59bcd77ada96475f07aeb5aed76f11",
    image: "Garden and veranda at Amani Farmhouse",
  },
  {
    hash: "545988d01328ff92acc0a031d93a7c4b1146f4f9",
    image: "Pool at Amani Safari Lodge",
  },
  {
    hash: "00c800cf0130ae83a7992b05019275dcdc76ba7b",
    image: "Lobo Luxury Lodge villa overlooking the plains",
  },
  {
    hash: "f27e68aa0a66d4546dbf8982ab0c296db10532be",
    image: "Lobo Luxury Camp overlooking the valley",
  },
];
function currentFilter() {
  const region = new URLSearchParams(location.search).get("region");
  return Math.max(
    0,
    filters.findIndex((r) => r.toLowerCase() === region),
  );
}
function subscribePhone(notify: () => void) {
  const mq = matchMedia("(max-width: 43.75rem)");
  mq.addEventListener("change", notify);
  return () => mq.removeEventListener("change", notify);
}
export function Stays() {
  const phone = useSyncExternalStore(
    subscribePhone,
    () => matchMedia("(max-width: 43.75rem)").matches,
    () => false,
  );
  const order = phone ? [1, 0, 3, 2, 4, 5] : [0, 1, 2, 3, 4, 5];
  const [filter, setFilter] = useState(0);
  const mosaic = useRef<HTMLDivElement>(null);
  const { choose } = useSelection();
  useEffect(() => {
    const update = () => setFilter(currentFilter());
    update();
    window.addEventListener("popstate", update);
    return () => window.removeEventListener("popstate", update);
  }, []);
  useEffect(() => {
    if (!mosaic.current || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const card = entry.target as HTMLAnchorElement;
        if (!entry.isIntersecting) {
          card.dataset.reveal = "pending";
        } else if (entry.intersectionRatio >= 0.4 ||
          entry.intersectionRect.height >= (entry.rootBounds?.height ?? Infinity) * 0.65 &&
          entry.intersectionRect.width >= card.clientWidth * 0.4) {
          card.dataset.reveal = "entered";
        }
      }
    }, { threshold: [0, 0.1, 0.2, 0.3, 0.4] });
    for (const card of mosaic.current.querySelectorAll<HTMLAnchorElement>(".tile")) {
      observer.observe(card);
    }
    return () => observer.disconnect();
  }, [filter]);
  function change(i: number) {
    if (filter === i) return;
    const url = new URL(location.href);
    if (i) url.searchParams.set("region", filters[i].toLowerCase());
    else url.searchParams.delete("region");
    url.hash = "stays";
    history.pushState(null, "", url);
    setFilter(i);
  }
  return (
    <section id="stays" data-audit-section="stays" className="stays padded">
      <h2>Luxury in wild Tanzania</h2>
      <div className="stay-options">
        <div
          className="filters"
          role="group"
          aria-label="Filter stays by region"
        >
          {filters.map((label, i) => (
            <button
              key={label}
              data-audit={"stays-" + (i ? label.toLowerCase() : "all")}
              aria-pressed={filter === i}
              onClick={() => change(i)}
            >
              {i === 0 ? (
                <>
                  <span className="wide-only">{label}</span>
                  <span className="phone-only">All</span>
                </>
              ) : (
                label
              )}
            </button>
          ))}
        </div>
        <div
          key={filter}
          ref={mosaic}
          className={"mosaic" + (filter ? " filtered" : "")}
          aria-live="polite"
        >
          {order.map((i) => {
            const p = properties[i];
            return filter && p.region !== filter - 1 ? null : (
              <a
                key={p.id}
                className={"tile depth-track " + p.id}
                data-audit={"stay-" + p.id}
                href={stayUrl(i)}
                onClick={() => choose(p.name)}
              >
                <Picture
                  photo={tilePhotos[i]}
                  className="photo depth-photo"
                  sizes="auto, (max-width: 43.75rem) 28.5rem, (max-width: 47.5rem) 100vw, 65vw"
                />
                <div className="tile-top">
                  <span>{i < 4 ? "Open now" : "Opening December 2026"}</span>
                  <Icon name="open" size={52} />
                </div>
                <div className="tile-copy">
                  <small>{p.area}</small>
                  <h3>{p.name}</h3>
                  <p>{p.intro}</p>
                  <small>{p.features}</small>
                  <strong>
                    {p.price
                      ? "From $" + p.price + " a night"
                      : "Price on request"}
                  </strong>
                </div>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
}
export function Activities() {
  const [active, setActive] = useState(1);

  return (
    <section
      id="activities"
      data-audit-section="activities"
      className="activities ink padded"
    >
      <div className="row">
        <h2>One day on safari</h2>
        <p>
          Up before the sun, <br />
          out until the stars.
        </p>
      </div>
      <div className="panels" role="group" aria-label="Safari activities">
        {activities.map(([time, name, photo, copy, where, cost], i) => (
          <button
            className="activity depth-track"
            key={name}
            aria-pressed={active === i}
            onClick={() => setActive(i)}
            data-audit={"activity-" + photo}
          >
            <Photo
              name={photo}
              className="depth-photo"
              sizes="(max-width:43.75rem) 49.375rem, (max-width:56.25rem) 100vw, 80vw"
            />
            <span className="time">
              {time}
              {active !== i && <Icon name="plus" />}
            </span>
            <span className="activity-copy">
              <span className="activity-name">{name}</span>
              {active === i && (
                <>
                  <span className="intro">{copy}</span>
                  <span className="facts">
                    <span>
                      <small>Where</small>
                      {where}
                    </span>
                    <span>
                      <small>Cost</small>
                      {cost}
                    </span>
                  </span>
                </>
              )}
            </span>
          </button>
        ))}
      </div>
      <div className="row end-row">
        <p>Can’t choose? Tell us what you love and we’ll plan the days.</p>
        <div className="actions">
          <Action tone="light" href="/activities">
            More activities
          </Action>
          <PlanLink />
        </div>
      </div>
    </section>
  );
}
export function Safaris() {
  const { choose } = useSelection();
  return (
    <section
      className="safaris padded"
      data-audit-section="ready-made-safaris"
      id="ready-made-safaris"
    >
      <h2 data-audit="safaris-title">How long have you got?</h2>
      <div className="safari-grid">
        {safaris.map(([title, days, photo, copy, slug]) => (
          <a
            key={slug}
            className="depth-track"
            href={"https://amanisafari.com/" + slug + "/"}
            onClick={() => choose(title)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Photo name={photo} sizes="(max-width:43.75rem) 100vw, 40vw" />
            <span aria-hidden="true" className="day-number depth-layer">
              {days}
            </span>
            <Photo
              name={`${photo}-cut`}
              sizes="(max-width:43.75rem) 100vw, 40vw"
            />
            <div>
              <div className="row">
                <strong>{days} days</strong>
                <h3>{title}</h3>
              </div>
              <p>{copy}</p>
            </div>
          </a>
        ))}
      </div>
      <div className="row end-row">
        <div className="safari-credit">
          <SafariLogo />
          <p>See the rest on the Amani Safaris site.</p>
        </div>
        <Action href="/safaris">More on Amani Safaris</Action>
      </div>
    </section>
  );
}
export function Rooms() {
  const [active, setActive] = useState(0);
  const room = rooms[active];
  return (
    <section
      id="find-your-room"
      className="rooms ink"
      data-audit-section="find-your-room"
    >
      <h2 className="depth-layer">Find your room</h2>
      <div className="photo room-art depth-track" key={room.hash}>
        <Picture
          className="photo depth-photo"
          photo={{ hash: room.hash, image: room.title + " at " + room.stay }}
          sizes="(max-width:56.25rem) 100vw, 60vw"
        />
      </div>
      <div className="room-copy" aria-live="polite">
        <b>{room.location}</b>
        <h3>{room.title}</h3>
        <p>{room.copy}</p>
        <Action href={stayUrl(room.property)}>See {room.stay}</Action>
      </div>
      <div className="room-picker" role="group" aria-label="Choose a room">
        {rooms.map((option, i) => (
          <button
            key={option.hash}
            aria-label={option.stay + " · " + option.title}
            onClick={() => setActive(i)}
            aria-pressed={i === active}
          >
            <Picture
              className="photo"
              photo={{ hash: option.hash, image: "" }}
              sizes="9.125rem"
            />
            <span className="wide-only">{option.stay}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
export function Questions() {
  const [open, setOpen] = useState([0]);
  return (
    <section
      className="questions ink padded"
      data-audit-section="questions"
      id="questions"
    >
      <span className="faq-image">
        <Photo name="questions" className="depth-photo" />
      </span>
      <div>
        <h2>Before you pack</h2>
        <p>Can’t find your answer? Our team in Arusha is on WhatsApp.</p>
        <Action href={whatsApp}>Chat on WhatsApp</Action>
      </div>
      <div>
        {questions.map(([q, a], i) => {
          const id = "faq-" + (i || "included"),
            expanded = open.includes(i);
          return (
            <div className="faq" key={q}>
              <h3>
                <button
                  data-audit={id}
                  aria-expanded={expanded}
                  aria-controls={id + "-answer"}
                  onClick={() =>
                    setOpen(
                      expanded ? open.filter((j) => i !== j) : [...open, i],
                    )
                  }
                >
                  {q}
                  <Icon name={expanded ? "faq-open" : "faq-closed"} size={24} />
                </button>
              </h3>
              <p
                id={id + "-answer"}
                data-audit={id + "-answer"}
                hidden={!expanded}
              >
                {a}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
