"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Action, Icon, Photo } from "./Media";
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
import questions from "./questions.json";

const filters = ["All six", ...regions];
function currentFilter() {
  const region = new URLSearchParams(location.search).get("region");
  return Math.max(
    0,
    filters.findIndex((r) => r.toLowerCase() === region),
  );
}
function subscribePhone(notify: () => void) {
  const mq = matchMedia("(max-width: 700px)");
  mq.addEventListener("change", notify);
  return () => mq.removeEventListener("change", notify);
}
export function Stays() {
  const phone = useSyncExternalStore(
    subscribePhone,
    () => matchMedia("(max-width: 700px)").matches,
    () => false,
  );
  const order = phone ? [1, 0, 3, 2, 4, 5] : [0, 1, 2, 3, 4, 5];
  const [filter, setFilter] = useState(0);
  const { choose } = useSelection();
  useEffect(() => {
    const update = () => setFilter(currentFilter());
    update();
    window.addEventListener("popstate", update);
    return () => window.removeEventListener("popstate", update);
  }, []);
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
          className={"mosaic" + (filter ? " filtered" : "")}
          aria-live="polite"
        >
          {order.map((i) => {
            const p = properties[i];
            return filter && p.region !== filter - 1 ? null : (
              <a
                key={p.id}
                className={"tile " + p.id}
                data-audit={"stay-" + p.id}
                href={stayUrl(i)}
                onClick={() => choose(p.name)}
              >
                <Photo
                  name={i === 3 && !phone ? "lodge-tile" : p.photo}
                  alt={p.alt}
                  sizes="(max-width: 700px) 820px, (max-width: 760px) 100vw, 65vw"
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
  const dialog = useRef<HTMLDialogElement>(null);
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
            className="activity"
            key={name}
            aria-pressed={active === i}
            onClick={() => setActive(i)}
            data-audit={"activity-" + photo}
          >
            <Photo
              name={photo}
              sizes="(max-width:700px) 790px, (max-width:900px) 100vw, 80vw"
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
          <Action tone="light" onClick={() => dialog.current?.showModal()}>
            More activities
          </Action>
          <PlanLink />
        </div>
      </div>
      <dialog ref={dialog} aria-labelledby="activity-title">
        <button
          className="close"
          aria-label="Close activities"
          onClick={() => dialog.current?.close()}
        >
          ×
        </button>
        <h3 id="activity-title">One day on safari</h3>
        {activities.map(([time, name, , copy, where, cost], i) => (
          <button
            key={name}
            className="overview"
            onClick={() => {
              setActive(i);
              dialog.current?.close();
              document
                .querySelectorAll<HTMLButtonElement>(".activity")
                [i]?.focus();
            }}
          >
            <b>
              {time} · {name}
            </b>
            <span>{copy}</span>
            <small>
              {where} · {cost}
            </small>
          </button>
        ))}
      </dialog>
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
            href={"https://amanisafari.com/" + slug + "/"}
            onClick={() => choose(title)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Photo name={photo} sizes="(max-width:700px) 100vw, 40vw" />
            <span aria-hidden="true" className="day-number">
              {days}
            </span>
            <Photo
              name={`${photo}-cut`}
              sizes="(max-width:700px) 100vw, 40vw"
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
        <p>See the rest on the Amani Safaris site.</p>
        <Action href="https://amanisafari.com/">More on Amani Safaris</Action>
      </div>
    </section>
  );
}
export function Rooms() {
  const [active, setActive] = useState(0);
  const [name, photo, property, copy] = rooms[active];
  return (
    <section
      id="find-your-room"
      className="rooms ink"
      data-audit-section="find-your-room"
    >
      <h2>Find your room</h2>
      <Photo
        name={photo}
        key={photo}
        alt={name + " at " + properties[property].name}
        sizes="(max-width:900px) 100vw, 60vw"
      />
      <div className="room-copy" aria-live="polite">
        <b>
          {property === 1
            ? "Eserian, Ngorongoro"
            : property === 2
              ? "Farmhouse, Arusha"
              : "Safari Lodge, Arusha"}
        </b>
        <h3>{name}</h3>
        <p>{copy}</p>
        <PlanLink label="Check dates" property={properties[property].name} />
      </div>
      <div className="room-picker" role="group" aria-label="Choose a room">
        {rooms.map(([label, pic], i) => (
          <button
            key={pic}
            aria-label={label}
            onClick={() => setActive(i)}
            aria-pressed={i === active}
          >
            <Photo name={pic} sizes="146px" />
            <span className="wide-only">{label}</span>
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
        <Photo name="questions" />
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
