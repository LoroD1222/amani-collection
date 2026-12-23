"use client";
import { useRef, useState, useEffect, type FormEvent } from "react";
import { regions, properties, safaris } from "./content";
import { readTrip, limits, months, type Party, type Trip } from "./trip";
import { Photo, Icon, Action } from "./Media";
import { useSelection } from "./Selection";

function Enquiry({ trip, close }: { trip: Trip; close: () => void }) {
  const { interest, choose } = useSelection();
  const [status, setStatus] = useState<
    "ready" | "pending" | "success" | "error"
  >("ready");
  const [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === "pending") return;
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    setStatus("pending");
    try {
      const res = await fetch("/api/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...fields, ...trip }),
        signal: AbortSignal.timeout(10000),
      });
      const json = await res.json();
      if (!res.ok || !json.fixture) {
        setError(json.message || "Please try again.");
        setStatus("error");
        return;
      }
      setStatus("success");
    } catch {
      setStatus("error");
      setError(
        "The test couldn’t finish. Check your connection and try again.",
      );
    }
  }
  return (
    <>
      <button aria-label="Close enquiry" className="close" onClick={close}>
        ×
      </button>
      <h3 id="enquiry-title">Your trip</h3>
      <p>
        {trip.regions.join(" · ")} · {trip.nights}{" "}
        {trip.nights === 1 ? "night" : "nights"} in {trip.month} ·{" "}
        {trip.adults + trip.children}{" "}
        {trip.adults + trip.children === 1 ? "guest" : "guests"}
      </p>
      {status === "success" ? (
        <div role="status">
          <p>Test complete. Nothing was sent or saved.</p>
          <Action onClick={close}>Back to trip</Action>
        </div>
      ) : (
        <form onSubmit={submit}>
          <p className="notice">
            Preview only. Use test details. No enquiry will be sent or saved.
          </p>
          <label>
            Property or safari
            <select value={interest} onChange={(e) => choose(e.target.value)}>
              <option value="">No preference</option>
              <optgroup label="Stays">
                {properties.map((p) => (
                  <option key={p.id}>{p.name}</option>
                ))}
              </optgroup>
              <optgroup label="Safaris">
                {safaris.map(([title]) => (
                  <option key={title}>{title}</option>
                ))}
              </optgroup>
            </select>
          </label>
          <label>
            Name
            <input
              name="name"
              required
              pattern=".*\S.*"
              maxLength={100}
              autoComplete="off"
            />
          </label>
          <label>
            Email
            <input
              name="email"
              type="email"
              required
              maxLength={254}
              autoComplete="off"
            />
          </label>
          <label>
            Message (optional)
            <textarea name="message" maxLength={2000} rows={3} />
          </label>
          <input
            type="text"
            name="website"
            hidden
            tabIndex={-1}
            autoComplete="off"
            aria-label="Leave blank"
          />
          {status === "error" && <p role="alert">{error}</p>}
          <button className="submit" disabled={status === "pending"}>
            {status === "pending"
              ? "Checking…"
              : status === "error"
                ? "Try again"
                : "Test enquiry"}
          </button>
        </form>
      )}
    </>
  );
}

export default function Planner() {
  const { interest, choose } = useSelection();
  const [chosen, setStops] = useState([1, 2]);
  const [month, setMonth] = useState(6);
  const [request, setParty] = useState<Party>({
    nights: 7,
    adults: 2,
    children: 0,
  });
  useEffect(() => {
    const previous = readTrip(
      Object.fromEntries(new URLSearchParams(location.search)),
    );
    if (!previous) return;
    const frame = requestAnimationFrame(() => {
      const { nights, adults, children } = previous;
      setParty({ nights, adults, children });
      setMonth(months.indexOf(previous.month));
      setStops(previous.regions.map((r) => regions.indexOf(r)));
      choose(previous.property || previous.safari);
    });
    return () => cancelAnimationFrame(frame);
  }, [choose]);
  const [attempt, setAttempt] = useState(0);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (attempt) ref.current?.showModal();
  }, [attempt]);
  const property = properties.find((p) => p.name === interest);
  const safari = safaris.find((s) => s[0] === interest);
  const stops =
    property && !chosen.includes(property.region)
      ? [...chosen, property.region].sort()
      : chosen;
  const party = { ...request, nights: Math.max(stops.length, request.nights) };
  const trip = {
    ...party,
    month: months[month],
    regions: stops.map((i) => regions[i]),
    property: property?.name ?? "",
    safari: safari?.[0] ?? "",
  };
  const itinerary = new URLSearchParams({
    ...trip,
    regions: trip.regions.join(","),
    adults: String(trip.adults),
    children: String(trip.children),
    nights: String(trip.nights),
  });
  function toggle(i: number) {
    const next = stops.includes(i)
      ? stops.filter((n) => n !== i)
      : [...stops, i].sort();
    if (property?.region === i && !next.includes(i)) choose("");
    if (next.length > party.nights) setParty({ ...party, nights: next.length });
    setStops(next);
  }
  const routeList = (
    <ol>
      <li>
        Land at Kilimanjaro<small>We’ll meet you at the airport</small>
      </li>
      {stops.map((i, j) => {
        const count =
          Math.floor(party.nights / stops.length) +
          (j >= stops.length - (party.nights % stops.length) ? 1 : 0);
        const stay =
          property?.region === i
            ? property.name
            : ["Safari Lodge", "Eserian", "Lamai Camp"][i];
        return (
          <li key={i}>
            {regions[i]}
            <small>
              {count} {count === 1 ? "night" : "nights"} at {stay}
            </small>
          </li>
        );
      })}
    </ol>
  );
  return (
    <section
      data-audit-section="plan-your-trip"
      id="plan-your-trip"
      className="planner padded"
    >
      <div className="planner-card">
        <div className="preview ink">
          <Photo
            name="river"
            alt="Wildebeest crossing the Mara River"
            sizes="(max-width:980px) 100vw, 45vw"
          />
          <div>
            <h2 data-audit="trip-title">Plan your trip</h2>
            {routeList}
          </div>
        </div>
        <div className="controls">
          <div>
            <div className="row">
              <h3>Where to?</h3>
              <small>Pick as many as you like</small>
            </div>
            <div className="regions">
              {(["lodge", "sunset", "lamai"] as const).map((photo, i) => (
                <button
                  key={photo}
                  aria-pressed={stops.includes(i)}
                  onClick={() => toggle(i)}
                >
                  <Photo name={photo} sizes="(max-width:680px) 40vw, 22vw" />
                  <i>{stops.includes(i) && <Icon name="tick" size={16} />}</i>
                  <span>
                    {regions[i]}
                    <small>{["2 stays", "1 stay", "3 stays"][i]}</small>
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="row">
              <h3>When?</h3>
              <small>River crossings are usually July to October</small>
            </div>
            <div className="months">
              {months.map((m, i) => (
                <button
                  key={m}
                  aria-label={m.slice(0, 3) + " · " + m}
                  aria-pressed={i === month}
                  onClick={() => setMonth(i)}
                >
                  {m.slice(0, 3)}
                </button>
              ))}
            </div>
          </div>
          <div className="party">
            {(Object.keys(party) as (keyof Party)[]).map((k) => (
              <div key={k}>
                <b data-audit-text>{k[0].toUpperCase() + k.slice(1)}</b>
                <div>
                  {([-1, 1] as const).map((d) => (
                    <button
                      key={d}
                      disabled={
                        d === 1
                          ? party[k] >= limits[k][1]
                          : party[k] <=
                            Math.max(
                              limits[k][0],
                              k === "nights" ? stops.length : 0,
                            )
                      }
                      aria-label={(d === 1 ? "Increase " : "Decrease ") + k}
                      onClick={() => setParty({ ...party, [k]: party[k] + d })}
                    >
                      <Icon name={d === 1 ? "more" : "less"} size={18} />
                    </button>
                  ))}
                  <output aria-label={k}>{party[k]}</output>
                </div>
              </div>
            ))}
          </div>
          <div className="send row">
            <div aria-live="polite">
              <h3>
                {party.nights} {party.nights === 1 ? "night" : "nights"} in{" "}
                {trip.month}
              </h3>
              <small>
                {stops.length
                  ? trip.regions.join(" and ") +
                    ", " +
                    party.adults +
                    (party.adults === 1 ? " adult" : " adults") +
                    (party.children
                      ? ", " +
                        party.children +
                        (party.children === 1 ? " child" : " children")
                      : "")
                  : "Pick at least one region"}
              </small>
            </div>
            <div className="phone-only itinerary">{routeList}</div>
            <div className="route-actions">
              <button
                className="direct-enquiry"
                disabled={!stops.length}
                onClick={() => setAttempt((a) => a + 1)}
              >
                Enquire directly
              </button>
              <a
                className="cta clay"
                aria-disabled={!stops.length}
                href={
                  stops.length
                    ? "/your-route?" + itinerary.toString()
                    : undefined
                }
              >
                <span>Get my route</span>
                <i>
                  <Icon name="arrow" size={22} />
                </i>
              </a>
            </div>
          </div>
        </div>
      </div>
      <dialog
        ref={ref}
        className="enquiry"
        aria-labelledby="enquiry-title"
        onClose={() => setAttempt(0)}
      >
        {attempt > 0 && (
          <Enquiry
            key={attempt}
            trip={trip}
            close={() => ref.current?.close()}
          />
        )}
      </dialog>
    </section>
  );
}
