"use client";
import { RotatingCards } from "../RotatingCards";
import { EserianMap } from "./EserianMap";
import {
  createContext,
  useContext,
  useLayoutEffect,
  useState,
  useRef,
  type ReactNode,
} from "react";
import { whatsApp } from "../content";
import { months } from "../trip";
import { CarouselArrow, Action, Icon } from "../Media";
import { Overlay, Confirmation, Gallery } from "./Overlay";
import { Picture, PictureSource, type PhotoCrop } from "./Picture";
import { featurePhotoCrops, roomPhotoCrops } from "./photo-crops";
import { Enquiry } from "./Enquiry";
import type { Option, PhotoSlot, Section } from "./model";

const excursionCrops: readonly PhotoCrop[] = [
  { media: "(max-width: 43.75rem)", width: "74.36vw", height: "102.56vw", scale: 1.1 },
  { width: "40vw", height: "39vw", scale: 1.1 },
];

const overviewCrops: readonly PhotoCrop[][] = [
  [
    { media: "(max-width: 43.75rem)", width: "90vw", height: "75vw", scale: 1.18 },
    { width: "65vw", height: "46vw", scale: 1.22 },
  ],
  [
    { media: "(max-width: 43.75rem)", width: "44vw", height: "34vw", scale: 1.18 },
    { width: "32vw", height: "23vw", scale: 1.22 },
  ],
];

const Booking = createContext({
  open: () => {},
  room: 0,
  choose: (_n: number) => {
    void _n;
  },
  people: "Two",
  setPeople: (_s: string) => {
    void _s;
  },
  month: 6,
  setMonth: (_n: number) => {
    void _n;
  },
});
function season(month: number) {
  return month >= 6 && month <= 9
    ? "Peak"
    : month >= 2 && month <= 4
      ? "Low"
      : "High";
}
function rateFor(rates: Option[], month: number, group: string) {
  return rates.find(
    (r) =>
      r.name.toLowerCase().includes(season(month).toLowerCase()) &&
      r.name.endsWith("=" + group),
  );
}
const arrivalDateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
});
const calendarDayOffsets: Partial<Record<string, number>> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7,
};

function ArrivalCalendar({
  value,
  onChange,
}: {
  value: string;
  onChange: (day: string) => void;
}) {
  const [shown, setShown] = useState(() =>
    value ? new Date(value + "T12:00:00") : new Date(),
  );
  const calendarDays = useRef<HTMLDivElement>(null);
  const focusDay = useRef(false);
  useLayoutEffect(() => {
    if (!focusDay.current) return;
    focusDay.current = false;
    calendarDays.current
      ?.querySelector<HTMLButtonElement>('button[tabindex="0"]')
      ?.focus();
  }, [shown]);
  const year = shown.getFullYear(),
    month = shown.getMonth(),
    focusedDay = shown.getDate();
  const format = (day: number) =>
    [
      year,
      String(month + 1).padStart(2, "0"),
      String(day).padStart(2, "0"),
    ].join("-");
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const heading = months[month] + " " + year;
  return (
    <section
      className="arrival-calendar"
      aria-labelledby="booking-arrival-heading"
      aria-describedby="booking-calendar-help"
    >
      <h3 id="booking-arrival-heading">Arrival date</h3>
      <p className="sr-only" id="booking-calendar-help">
        Use the arrow keys to move between dates. Press Enter or Space to select.
      </p>
      <div className="calendar-nav">
        <strong aria-live="polite">{heading}</strong>
        {[-1, 1].map((delta) => (
          <button
            type="button"
            key={delta}
            aria-label={delta < 0 ? "Previous month" : "Next month"}
            onClick={() => setShown(new Date(year, month + delta, 1))}
          >
            <CarouselArrow previous={delta < 0} />
          </button>
        ))}
      </div>
      <div className="calendar-days" ref={calendarDays}>
        {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((day) => (
          <small key={day}>{day}</small>
        ))}
        {Array.from({ length: days }, (_, i) => (
          <button
            type="button"
            key={i}
            style={i === 0 ? { gridColumnStart: offset + 1 } : undefined}
            aria-label={months[month] + " " + (i + 1) + ", " + year}
            aria-pressed={value === format(i + 1)}
            tabIndex={i + 1 === focusedDay ? 0 : -1}
            onFocus={() => {
              if (i + 1 !== focusedDay) setShown(new Date(year, month, i + 1));
            }}
            onKeyDown={(event) => {
              const offset = calendarDayOffsets[event.key];
              if (typeof offset !== "number") return;
              event.preventDefault();
              focusDay.current = true;
              setShown(new Date(year, month, i + 1 + offset));
            }}
            onClick={() => {
              if (i + 1 !== focusedDay) setShown(new Date(year, month, i + 1));
              onChange(format(i + 1));
            }}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <output className="calendar-selection">
        {value
          ? arrivalDateFormat.format(new Date(value + "T12:00:00"))
          : "Choose a day"}
      </output>
    </section>
  );
}
export function StayControls({
  name,
  rooms,
  rates,
  photo,
  children,
}: {
  name: string;
  rooms: Option[];
  rates: Option[];
  photo: PhotoSlot;
  children: ReactNode;
}) {
  const [room, choose] = useState(0),
    [people, setPeople] = useState("Two"),
    [month, setMonth] = useState(name === "Eserian Ngorongoro" ? 6 : 2),
    [date, setDate] = useState(""),
    [nights, setNights] = useState(3),
    [view, setView] = useState(""),
    [summary, setSummary] = useState<string[]>([]);
  const roomName = rooms[room]?.text[0] || name,
    selectedMonth = date ? Number(date.slice(5, 7)) - 1 : month;
  const selectedRate = rateFor(rates, selectedMonth, people);
  const rate = selectedRate?.text.find((t) =>
    /^\$[\d,]+$/.test(t),
  );
  const validNights = Number.isInteger(nights) && nights >= 1 && nights <= 60;
  const details = [
    name,
    roomName,
    date,
    nights + " nights",
    people + " guests",
  ];
  return (
    <Booking.Provider
      value={{
        open: () => setView("book"),
        room,
        choose,
        people,
        setPeople,
        month,
        setMonth,
      }}
    >
      {children}
      {view === "book" && (
        <Overlay
          id="booking-panel"
          title={"Check dates at " + name}
          close={() => setView("")}
        >
          <div className="booking-content">
            <div className="booking-heading">
              <Picture
                photo={rooms[room]?.photos[0] || photo}
                decorative
                priority
                sizes="4.5rem"
              />
              <div>
                <h2>Check dates</h2>
                <p>{name}</p>
                {roomName !== name && <small>{roomName}</small>}
              </div>
            </div>
            <div className="booking-details">
              <ArrivalCalendar
                value={date}
                onChange={(next) => {
                  setDate(next);
                  if (next) setMonth(Number(next.slice(5, 7)) - 1);
                }}
              />
              <section
                className="booking-stay"
                aria-labelledby="booking-stay-heading"
              >
                <h3 id="booking-stay-heading">Guests and nights</h3>
                <div className="collection-form">
                  <label>
                    Guests
                    <select
                      value={people}
                      onChange={(e) => setPeople(e.target.value)}
                    >
                      {Array.from(
                        new Set(
                          rates.length
                            ? rates.map((r) => r.name.split("People=")[1])
                            : ["One", "Two", "Family"],
                        ),
                      ).map((p) => (
                        <option key={p}>{p}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Nights
                    <input
                      type="number"
                      min="1"
                      max="60"
                      value={nights || ""}
                      onChange={(e) => setNights(Number(e.target.value))}
                    />
                  </label>
                </div>
                <div className="booking-rate" aria-live="polite">
                  <span>Nightly rate</span>
                  <strong>{rate || "Price on request"}</strong>
                  {rate && <small>{selectedRate?.text.at(-4)}</small>}
                </div>
              </section>
            </div>
            <section
              className="booking-contact"
              aria-labelledby="booking-contact-heading"
            >
              <h3 id="booking-contact-heading">Contact details</h3>
              <Enquiry
                disabled={!date || !validNights}
                submitHint={
                  !date
                    ? "Choose an arrival date to continue."
                    : !validNights
                      ? "Enter between 1 and 60 nights."
                      : undefined
                }
                label="Send request"
                summary={details.join(" · ")}
                done={() => {
                  setSummary(details);
                  setView("sent");
                }}
              />
            </section>
          </div>
        </Overlay>
      )}
      {view === "sent" && (
        <Confirmation summary={summary} close={() => setView("")} />
      )}
    </Booking.Provider>
  );
}
export function Book({
  label = "Check dates",
  mobileLabel,
}: {
  label?: string;
  mobileLabel?: string;
}) {
  const book = useContext(Booking);
  return (
    <Action
      onClick={(e) => {
        e.currentTarget.focus({ preventScroll: true });
        book.open();
      }}
    >
      {mobileLabel ? (
        <>
          <b className="booking-desktop-label">{label}</b>
          <b className="booking-mobile-label">{mobileLabel}</b>
        </>
      ) : (
        label
      )}
    </Action>
  );
}
export function Rooms({
  options,
  heading,
  mobileBookLabel,
}: {
  options: Option[];
  heading: string;
  mobileBookLabel?: string;
}) {
  const b = useContext(Booking);
  const r = options[b.room];
  const impression = r?.text[3] === "Artist’s impression";
  const roomDetail = (index: number) =>
    options[index].text[(impression ? 5 : 4) + 2 * index];
  if (!r) return null;
  return (
    <div className="rooms-feature">
      <div className="room-scene depth-track">
        <h2 className="room-intro">{heading}</h2>
        {impression && <small className="villa-credit">{r.text[3]}</small>}
        <div className="room-photos">
          {options.map((option, i) => (
            <div
              key={option.name}
              aria-hidden={i !== b.room}
              data-veranda={option.name === "Tent=Your veranda" || undefined}
            >
              <Picture photo={option.photos[0]} className="drift-photo" crops={roomPhotoCrops} />
            </div>
          ))}
        </div>
      </div>
      <div className="room-description">
        <small>{impression ? r.text[3] : roomDetail(b.room)}</small>
        <h2>{r.text[0]}</h2>
        <p>{r.text[1]}</p>
        <Book label={r.text[2]} mobileLabel={mobileBookLabel} />
      </div>
      <div className="room-tabs">
        {options.map((v, i) => (
          <button
            key={v.name}
            aria-pressed={b.room === i}
            onClick={() => b.choose(i)}
          >
            <Picture photo={v.photos[0]} sizes="6.25rem" />
            <span>
              {v.text[0]}
              <small>{roomDetail(i)}</small>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
export function Prices({
  illustrated = false,
  seasonalMonths = false,
  options,
  section,
}: {
  illustrated?: boolean;
  seasonalMonths?: boolean;
  options: Option[];
  section: Section;
}) {
  const b = useContext(Booking),
    groups = Array.from(
      new Set(options.map((v) => v.name.split("People=")[1])),
    ),
    v = rateFor(options, b.month, b.people);
  const lines = v?.text || section.text,
    at = lines.lastIndexOf("Prices");
  const foreground = v?.photos[1]?.image === "Flamingos in front of the price" ? v.photos[1] : undefined;
  return (
    <div className="price-card">
      <div>
        <h2>Prices</h2>
        <h3>How many of you?</h3>
        <div className="choice-row" role="group" aria-label="Number of guests">
          {groups.map((g, i) => (
            <button
              key={g}
              onClick={() => b.setPeople(g)}
              aria-pressed={b.people === g}
            >
              {illustrated ? lines[i + 1] : g}
            </button>
          ))}
        </div>
        <h3>When?</h3>
        <div className="choice-row" role="group" aria-label="Travel month">
          {months.map((m, i) => (
            <button
              key={m}
              data-in-season={
                (seasonalMonths && season(i) === season(b.month)) || undefined
              }
              aria-pressed={i === b.month}
              onClick={() => b.setMonth(i)}
            >
              {m.slice(0, 3)}
            </button>
          ))}
        </div>
        <p>{lines[at + 1]}</p>
        <Book label={illustrated ? lines[at - 1] : undefined} />
        {illustrated && (
          <div className="mobile-rate-contact">
            <Action href={whatsApp} chat>
              Ask on WhatsApp
            </Action>
          </div>
        )}
      </div>
      <div className="rate-picture depth-track" data-drift-exit={foreground ? "panel" : undefined}>
        <Picture className={foreground ? "drift-art" : "drift-photo"} photo={v?.photos[0] || section.photos[0]} />
        <div key={v?.name}>
          <p>{lines[at + 2]}</p>
          <h2>{lines[at + 3]}</h2>
          {foreground && (
            <Picture photo={foreground} className="rate-foreground drift-art" />
          )}
          <h3>{lines[at + 4]}</h3>
          <p>{lines[at + 5]}</p>
        </div>
      </div>
    </div>
  );
}
export function Photos({
  photos,
  all,
  mobileAlternate,
  mobileCover,
  artCaption,
}: {
  artCaption?: string;
  mobileAlternate?: PhotoSlot;
  mobileCover?: PhotoSlot;
  photos: PhotoSlot[];
  all: PhotoSlot[];
}) {
  const [start, setStart] = useState<number | null>(null);
  return (
    <>
      <div className="overview-photos depth-track">
        {photos.slice(0, 3).map((p, i) => (
          <button
            key={i}
            onClick={(event) => {
              event.currentTarget.focus({ preventScroll: true });
              setStart(
                Math.max(
                  0,
                  i === 0
                    ? 0
                    : all.findIndex(
                        (a) =>
                          a.hash ===
                          (i === 2 &&
                          mobileAlternate &&
                          window.matchMedia("(max-width:43.75rem)").matches
                            ? mobileAlternate.hash
                            : p.hash),
                      ),
                ),
              );
            }}
            aria-label={
              i === 0
                ? "See all photos"
                : i === 2 && mobileAlternate
                  ? "Open property gallery"
                  : "Open gallery: " + p.image
            }
          >
            {(i === 2 && mobileAlternate) || (i === 0 && mobileCover) ? (
              <picture>
                <PictureSource
                  media="(max-width:43.75rem)"
                  photo={i === 0 ? mobileCover : mobileAlternate}
                  crops={overviewCrops[i === 0 ? 0 : 1]}
                />
                <Picture photo={p} className="drift-photo" crops={overviewCrops[i === 0 ? 0 : 1]} />
              </picture>
            ) : (
              <Picture photo={p} className="drift-photo" crops={overviewCrops[i === 0 ? 0 : 1]} />
            )}
            {i === 0 && artCaption && (
              <small className="art-caption">{artCaption}</small>
            )}
            {i === 0 && (
              <span className="gallery-open-label">
                See all photos
                <Icon name="arrow-dark" />
              </span>
            )}
          </button>
        ))}
      </div>
      {start !== null && (
        <Gallery photos={all} start={start} close={() => setStart(null)} />
      )}
    </>
  );
}
export function Questions({
  options,
  labels,
}: {
  options: Option[];
  labels?: string[];
}) {
  const [topic, setTopic] = useState(0);
  const q = options[topic]?.text.slice(2) || [];
  return (
    <>
      <div className="choice-row">
        {options.map((o, i) => (
          <button
            key={o.name}
            aria-pressed={i === topic}
            onClick={() => setTopic(i)}
          >
            {labels?.[i] ?? o.name.split("=")[1]}
          </button>
        ))}
      </div>
      {q.map(
        (s, i) =>
          s.endsWith("?") && (
            <details key={s} name="stay-faq" open={i === 0}>
              <summary>{s}</summary>
              {q[i + 1] && !q[i + 1].endsWith("?") ? (
                <p>{q[i + 1]}</p>
              ) : (
                <a href="/contact#write">Ask our reservations team</a>
              )}
            </details>
          ),
      )}
    </>
  );
}
export function FeatureOptions({
  options,
  section,
  group,
  illustratedStay,
  safariLodge,
  lobo,
  lamai = false,
  farmhouse = false,
  eserian = false,
}: {
  options: Option[];
  section: Section;
  group: string;
  illustratedStay: boolean;
  safariLodge: boolean;
  lobo?: "camp" | "lodge";
  lamai?: boolean;
  farmhouse?: boolean;
  eserian?: boolean;
}) {
  const [selected, setSelected] = useState(0),
    active = options[selected],
    touch = useRef<{ x: number; y: number } | null>(null);
  const mapPanel = useRef<HTMLDivElement>(null);
  const label = (o: Option) => o.name.split("=").at(-1) || o.name;
  const step = (delta: number) =>
    setSelected((i) => (i + delta + options.length) % options.length);
  function selectExcursion(card: HTMLButtonElement, index: number) {
    setSelected(index);
    if (!lamai || !matchMedia("(max-width: 43.75rem)").matches) return;
    const rail = card.parentElement;
    if (!rail) return;
    const railBox = rail.getBoundingClientRect();
    const cardBox = card.getBoundingClientRect();
    rail.scrollTo({
      left: rail.scrollLeft + cardBox.left - railBox.left + (cardBox.width - railBox.width) / 2,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }
  const swipe = {
    onTouchStart: (e: React.TouchEvent) => {
      const point = e.touches[0];
      touch.current = e.touches.length === 1 ? { x: point.clientX, y: point.clientY } : null;
    },
    onTouchEnd: (e: React.TouchEvent) => {
      const start = touch.current;
      touch.current = null;
      if (!start || e.touches.length) return;
      const point = e.changedTouches[0];
      const dx = point.clientX - start.x;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(point.clientY - start.y)) step(dx > 0 ? -1 : 1);
    },
    onTouchCancel: () => {
      touch.current = null;
    },
  };
  if (group === "days")
    return (
      <div className="days-wall ink">
        <div className="catalog-intro">
          <h2>{section.text[0]}</h2>
          <p>{section.text[1]}</p>
        </div>
        <RotatingCards className="excursions depth-track" label={section.text[0]} count={options.length} advance={() => step(1)}>
          {options.map((v, i) => {
            const name =
                lobo && label(v) === "Birdwatching" ? "Birds" : label(v),
              at = v.text.indexOf(name);
            return (
              <button
                key={v.name}
                aria-pressed={selected === i}
                onClick={(event) => selectExcursion(event.currentTarget, i)}
              >
                <Picture
                  className="drift-photo"
                  photo={v.photos[i]}
                  crops={excursionCrops}
                />
                <small>{v.text[at - 1]}</small>
                <div>
                  <h3>{name}</h3>
                  {(illustratedStay || selected === i) && (
                    <p>{v.text[at + 1]}</p>
                  )}
                </div>
              </button>
            );
          })}
        </RotatingCards>
        {!illustratedStay && (
          <Action tone="light" href="/activities">
            Explore activities
          </Action>
        )}
      </div>
    );
  if (group === "food")
    return (
      <div className="food-feature">
        <div className="big-scene depth-track">
          <Picture className="drift-photo" photo={section.photos[0]} crops={featurePhotoCrops} />
          <div>
            <h2>{section.text[0]}</h2>
          </div>
        </div>
        <div className="food-slider" {...swipe}>
          <div>
            <h3>{active.text[0]}</h3>
            <p>{active.text[1]}</p>
            <Action tone="light" href="/restaurants">
              {active.text[2]}
            </Action>
            <div className="gallery-control">
              <button aria-label="Previous dish" onClick={() => step(-1)}>
                <CarouselArrow previous />
              </button>
              <button aria-label="Next dish" onClick={() => step(1)}>
                <CarouselArrow />
              </button>
            </div>
            <h4>{active.text[3]}</h4>
            <small>{active.text[4]}</small>
          </div>
          <Picture
            key={selected}
            photo={
              active.photos.find(
                (p) =>
                  p.image.toLowerCase().includes(label(active).toLowerCase()) &&
                  !p.image.includes("loop"),
              ) || active.photos[selected]
            }
          />
        </div>
      </div>
    );
  const regionalMap = lobo
    ? lobo === "camp"
      ? "lobo-camp"
      : "lobo-lodge"
    : safariLodge
      ? "safari-lodge"
      : "farmhouse";
  const routeNames = lobo
    ? ["plane", "road", "mara"]
    : ["airport", "crater", "serengeti"];
  const map = group === "map",
    heading = map
      ? active.text.find((t) =>
          /the road to|getting to|how to get|getting here|way to/i.test(t),
        ) || "Getting here"
      : section.text[0];
  const mapTitlePrefix = eserian ? "The road " : "The road to ";
  const splitMapTitle = map && (farmhouse || safariLodge || eserian) && heading.startsWith(mapTitlePrefix);
  const campIncluded = lobo === "camp" && group === "included";
  const coffeeForeground = safariLodge && group === "included" && selected === 0;
  const lionForeground = lobo === "camp" && group === "wildlife";
  const layered = Boolean((coffeeForeground || lionForeground) && active.photos[1]);
  const firstOption = campIncluded ? active.text.indexOf(label(options[0])) : 1;
  const blocks = map
    ? active.text.slice(active.text.findIndex((t) => t === heading) + 1)
    : active.text
        .slice(firstOption)
        .filter((line) => line !== "Artist’s impression");
  return (
    <>
      <div
        className={"big-scene scene-feature " + (map ? "arrival-map" : "depth-track")}
        id={map ? "transfer-map" : undefined}
        ref={map ? mapPanel : undefined}
        data-drift-exit={layered ? "panel" : undefined}
        data-option={selected}
        {...swipe}
      >
        {map && eserian ? (
          <EserianMap route={selected} />
        ) : map && (farmhouse || safariLodge || lobo) ? (
          <picture className="farm-map-art" key={selected}>
            {selected === 0 && (
              <source
                media="(max-width:43.75rem)"
                srcSet={`/media/${regionalMap}/map-${routeNames[0]}-mobile.webp`}
              />
            )}
            <img
              src={
                `/media/${regionalMap}/map-` + routeNames[selected] + ".webp"
              }
              alt={
                label(active) +
                ": " +
                active.text.slice(0, active.text.indexOf(heading)).join(", ")
              }
              width={1440}
              height={760}
            />
          </picture>
        ) : map && lamai ? (
          <picture>
            {selected === 0 && (
              <source
                media="(max-width:43.75rem)"
                srcSet="/media/lamai/map-plane-phone.webp"
              />
            )}
            <img
              data-mode={selected === 0 ? "plane" : "road"}
              className="lamai-map-art"
              src={
                "/media/lamai/map-" +
                ["plane", "road", "eserian"][selected] +
                ".webp"
              }
              alt={
                label(active) +
                ": " +
                active.text.slice(0, active.text.indexOf(heading)).join(", ")
              }
              width={1440}
              height={685}
              loading="lazy"
            />
          </picture>
        ) : (
          <Picture
            key={selected}
            className={map ? "" : layered ? "drift-art" : "drift-photo"}
            photo={active.photos[0] || section.photos[0]}
            crops={group === "included" && !layered ? featurePhotoCrops : undefined}
          />
        )}
        <h2>
          {splitMapTitle ? (
            <>
              {mapTitlePrefix}
              <span className="map-title-destination">{heading.slice(mapTitlePrefix.length)}</span>
            </>
          ) : heading}
        </h2>
        {coffeeForeground && (
          <Picture photo={active.photos[1]} className="coffee-tour-foreground drift-art" decorative />
        )}
        {lionForeground && active.photos[1] && (
          <Picture
            photo={active.photos[1]}
            className="camp-lioness drift-art"
            decorative
          />
        )}
        {campIncluded && firstOption > 1 && (
          <small className="art-caption">{active.text[1]}</small>
        )}
        {lobo && active.text.includes("Artist’s impression") && (
          <small className="art-caption">Artist’s impression</small>
        )}
        {map && !illustratedStay && (
          <div className="arrival-stops">
            {active.text.slice(0, active.text.indexOf(heading)).map((s, i) => (
              <span key={i}>{s}</span>
            ))}
          </div>
        )}
      </div>
      <div className={map ? "feature-strip direction-tabs" : "feature-strip"}>
        {options.map((v, i) => (
          <button
            key={v.name}
            aria-pressed={selected === i}
            aria-controls={map ? "transfer-map" : undefined}
            onClick={() => {
              setSelected(i);
              if (!map || !matchMedia("(max-width: 43.75rem)").matches) return;
              const panel = mapPanel.current;
              const tabs = panel?.closest("main")?.querySelector(".section-tabs");
              if (panel && panel.getBoundingClientRect().top < (tabs?.getBoundingClientRect().bottom ?? 0)) {
                panel.scrollIntoView({
                  block: "start",
                  behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
                });
              }
            }}
          >
            <h3>{blocks[i * 2] || label(v)}</h3>
            <p>{blocks[i * 2 + 1]}</p>
          </button>
        ))}
      </div>
      {(group === "included" || (lobo && group === "wildlife")) && (
        <p className="included-caption" aria-live="polite">
          {blocks[selected * 2 + 1]}
        </p>
      )}
      {map && (
        <div
          className={
            eserian || safariLodge || lobo ? "transfer-row" : "section-link"
          }
        >
          {illustratedStay && <p>{section.text.at(-2)}</p>}
          <Action tone="dark" href={whatsApp} chat={illustratedStay}>
            Ask about transfers
          </Action>
        </div>
      )}
    </>
  );
}
