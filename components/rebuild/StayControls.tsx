"use client";
import { createContext, useContext, useState, type ReactNode } from "react";
import { months } from "../trip";
import { Action } from "../Media";
import { Overlay, Confirmation, Gallery } from "./Overlay";
import { Picture } from "./Picture";
import { Enquiry } from "./Enquiry";
import type { Option, PhotoSlot, Section } from "./model";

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
  const rate = rateFor(rates, selectedMonth, people)?.text.find((t) =>
    /^\$[\d,]+$/.test(t),
  );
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
          <div className="booking-grid">
            <div className="booking-room">
              <Picture photo={rooms[room]?.photos[0] || photo} priority />
              <div>
                <small>Your room</small>
                <h3>{roomName}</h3>
              </div>
            </div>
            <div className="panel-copy">
              <h2>When are you coming?</h2>
              <div className="collection-form">
                <label>
                  Arrival
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => {
                      setDate(e.target.value);
                      if (e.target.value)
                        setMonth(Number(e.target.value.slice(5, 7)) - 1);
                    }}
                    required
                  />
                </label>
                <label>
                  How many of you?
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
                  How many nights?
                  <input
                    type="number"
                    min="1"
                    max="60"
                    value={nights || ""}
                    onChange={(e) => setNights(Number(e.target.value))}
                  />
                </label>
              </div>
              <p>
                {rate
                  ? rate +
                    " · " +
                    rateFor(rates, selectedMonth, people)?.text.at(-4)
                  : "Price on request"}
              </p>
              {date &&
              nights >= 1 &&
              nights <= 60 &&
              Number.isInteger(nights) ? (
                <Enquiry
                  label="Send request"
                  summary={details.join(" · ")}
                  done={() => {
                    setSummary(details);
                    setView("sent");
                  }}
                />
              ) : (
                <small>
                  Choose an arrival date and 1–60 nights to send a request.
                </small>
              )}
            </div>
          </div>
        </Overlay>
      )}
      {view === "sent" && (
        <Confirmation summary={summary} close={() => setView("")} />
      )}
    </Booking.Provider>
  );
}
export function Book({ label = "Check dates" }: { label?: string }) {
  const book = useContext(Booking);
  return <Action onClick={book.open}>{label}</Action>;
}
export function Rooms({ options }: { options: Option[] }) {
  const b = useContext(Booking);
  const r = options[b.room];
  if (!r) return null;
  return (
    <div className="rooms-feature">
      <div className="big-scene">
        <Picture key={b.room} photo={r.photos[0]} />
        <div>
          <h2>{r.text[0]}</h2>
          <p>{r.text[1]}</p>
          <Book />
        </div>
      </div>
      <div className="room-tabs">
        {options.map((v, i) => (
          <button
            key={v.name}
            aria-pressed={b.room === i}
            onClick={() => b.choose(i)}
          >
            <Picture photo={v.photos[0]} sizes="100px" />
            {v.text[0]}
          </button>
        ))}
      </div>
    </div>
  );
}
export function Prices({
  options,
  section,
}: {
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
  return (
    <div className="price-card">
      <div>
        <h2>Prices</h2>
        <h3>How many of you?</h3>
        <div className="choice-row">
          {groups.map((g) => (
            <button
              key={g}
              onClick={() => b.setPeople(g)}
              aria-pressed={b.people === g}
            >
              {g}
            </button>
          ))}
        </div>
        <h3>When?</h3>
        <div className="choice-row">
          {months.map((m, i) => (
            <button
              key={m}
              aria-pressed={i === b.month}
              onClick={() => b.setMonth(i)}
            >
              {m.slice(0, 3)}
            </button>
          ))}
        </div>
        <p>{lines[at + 1]}</p>
        <Book />
      </div>
      <div className="rate-picture">
        <Picture photo={section.photos[0]} />
        <div key={v?.name}>
          <p>{lines[at + 2]}</p>
          <h2>{lines[at + 3]}</h2>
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
}: {
  photos: PhotoSlot[];
  all: PhotoSlot[];
}) {
  const [start, setStart] = useState<number | null>(null);
  return (
    <>
      <div className="overview-photos">
        {photos.slice(0, 3).map((p, i) => (
          <button
            key={i}
            onClick={() =>
              setStart(
                Math.max(
                  0,
                  all.findIndex((a) => a.hash === p.hash),
                ),
              )
            }
            aria-label={"Open gallery: " + p.image}
          >
            <Picture photo={p} sizes="65vw" />
            {i === 0 && <span>See all photos ↗</span>}
          </button>
        ))}
      </div>
      {start !== null && (
        <Gallery photos={all} start={start} close={() => setStart(null)} />
      )}
    </>
  );
}
export function Questions({ options }: { options: Option[] }) {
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
            {o.name.split("=")[1]}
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
}: {
  options: Option[];
  section: Section;
}) {
  const [selected, setSelected] = useState(0);
  const active = options[selected];
  const label = (o: Option) => o.name.split("=").at(-1) || o.name;
  const title = section.text[0];
  const lines = active?.text || section.text;
  const description = lines.filter((t) => t.length > 55);
  return (
    <>
      <div className="big-scene">
        <Picture
          key={selected}
          photo={active?.photos[0] || section.photos[0]}
        />
        <div>
          <h2>{title}</h2>
        </div>
      </div>
      <div className="feature-options">
        <div className="choice-row">
          {options.map((o, i) => (
            <button
              key={o.name}
              aria-pressed={selected === i}
              onClick={() => setSelected(i)}
            >
              {label(o)}
            </button>
          ))}
        </div>
        <div className="copy-columns">
          {description.map((s, i) => (
            <p key={i}>{s}</p>
          ))}
        </div>
      </div>
    </>
  );
}
