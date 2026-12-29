"use client";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Menu } from "../Hero";
import { properties, whatsApp } from "../content";
import { months } from "../trip";
import { Action, Photo } from "../Media";
import { Confirmation } from "./Overlay";
import { Enquiry } from "./Enquiry";
import { Picture } from "./Picture";
import wishes from "./wishes.json";

const steps = ["Where", "When", "Who", "What", "You"];
const order = [2, 3, 1, 4, 5, 0];
const short = [
  "Lamai Camp",
  "Eserian",
  "Farmhouse",
  "Safari Lodge",
  "Lobo Lodge",
  "Lobo Camp",
];
function Counter({
  label,
  value,
  change,
  min = 0,
  max = 60,
}: {
  label: string;
  value: number;
  change: (v: number) => void;
  min?: number;
  max?: number;
}) {
  return (
    <div className="step-counter">
      <button
        aria-label={"Fewer " + label}
        disabled={value <= min}
        onClick={() => change(value - 1)}
      >
        −
      </button>
      <output aria-label={label}>{value}</output>
      <button
        aria-label={"More " + label}
        disabled={value >= max}
        onClick={() => change(value + 1)}
      >
        +
      </button>
    </div>
  );
}
export function TripBuilder({ stay }: { stay: string }) {
  const selected = properties.findIndex(
    (p) => p.name === stay || p.slug === stay,
  );
  const [nights, setNights] = useState(
      selected < 0
        ? [3, 3, 0, 1, 0, 0]
        : properties.map((_, i) => (i === selected ? 1 : 0)),
    ),
    [step, setStep] = useState(0),
    [month, setMonth] = useState(6),
    [adults, setAdults] = useState(2),
    [kids, setKids] = useState(0),
    [activities, setActivities] = useState([
      "Walking safari",
      "River crossing",
    ]),
    [sent, setSent] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const [highlight, setHighlight] = useState(-1);
  const total = nights.reduce((a, b) => a + b, 0);
  const transition = useRef<ViewTransition | null>(null);
  const [draft, setDraft] = useState({ name: "", replyTo: "", message: "" });
  function go(n: number) {
    if (n === step) return;
    const change = () => {
      flushSync(() => setStep(n));
      title.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    };
    transition.current?.skipTransition();
    if (
      !document.startViewTransition ||
      !matchMedia(
        "(max-width: 43.75rem) and (prefers-reduced-motion: no-preference)",
      ).matches
    ) {
      change();
      return;
    }
    document.documentElement.setAttribute(
      "data-planner-push",
      n > step ? "left" : "right",
    );
    const active = document.startViewTransition(change);
    transition.current = active;
    void active.finished.finally(() => {
      if (transition.current === active) {
        document.documentElement.removeAttribute("data-planner-push");
        transition.current = null;
      }
    });
  }
  const summary = [
    ...order
      .filter((i) => nights[i])
      .map((i) => short[i] + ": " + nights[i] + " nights"),
    months[month],
    adults + " adults",
    kids + " children",
    ...activities,
  ];
  return (
    <div
      className={"trip-builder trip-step-" + (step + 1)}
      data-audit-section="trip-builder"
    >
      <Menu detail />
      <div
        className="step-progress"
        aria-label={"Step " + (step + 1) + " of 5"}
      >
        {steps.map((s, i) => (
          <button
            key={s}
            aria-label={s}
            data-complete={i <= step}
            disabled={i > step}
            aria-current={i === step ? "step" : undefined}
            onClick={() => go(i)}
          >
            {s}
          </button>
        ))}
      </div>
      <div className="builder-grid">
        <div className="builder-main">
          <h1 tabIndex={-1} ref={title}>
            {
              [
                "Pick your lodges",
                "When do you want to come?",
                "Who’s coming?",
                "Pick your activities",
                "Almost there",
              ][step]
            }
          </h1>
          {step === 0 && (
            <>
              <p>
                Add nights where you’d like to stay. We’ll sort out the drives
                and flights in between.
              </p>
              <div className="lodge-nights">
                {order.map((i) => (
                  <div
                    key={i}
                    id={"nights-" + i}
                    data-highlight={highlight === i}
                  >
                    <Photo name={properties[i].photo} sizes="5rem" alt="" />
                    <div>
                      <strong>{short[i]}</strong>
                      <small>{properties[i].area}</small>
                    </div>
                    <Counter
                      label={"nights at " + short[i]}
                      value={nights[i]}
                      change={(v) =>
                        setNights((n) => n.map((x, j) => (j === i ? v : x)))
                      }
                    />
                  </div>
                ))}
              </div>
            </>
          )}
          {step === 1 && (
            <div className="month-grid">
              {months.map((m, i) => (
                <button
                  key={m}
                  aria-pressed={i === month}
                  onClick={() => setMonth(i)}
                >
                  {m.slice(0, 3)}
                </button>
              ))}
            </div>
          )}
          {step === 2 && (
            <div className="people-picks">
              <div>
                <h2>Adults</h2>
                <Counter
                  label="adults"
                  min={1}
                  max={30}
                  value={adults}
                  change={setAdults}
                />
              </div>
              <div>
                <h2>Children</h2>
                <Counter
                  label="children"
                  max={30}
                  value={kids}
                  change={setKids}
                />
              </div>
            </div>
          )}
          {step === 3 && (
            <>
              <p>
                Tick what sounds good. You can still change your mind later.
              </p>
              <div className="wish-grid">
                {wishes.map((w) => (
                  <button
                    key={w.label}
                    aria-pressed={activities.includes(w.label)}
                    onClick={() =>
                      setActivities((old) =>
                        old.includes(w.label)
                          ? old.filter((s) => s !== w.label)
                          : [...old, w.label],
                      )
                    }
                  >
                    <Picture
                      photo={{ hash: w.hash, image: "" }}
                      sizes="(max-width:43.75rem) 48vw, 25vw"
                    />
                    <span>{w.label}</span>
                  </button>
                ))}
              </div>
            </>
          )}
          {step === 4 && (
            <>
              <p>
                We’ll write back with a route and a price. There’s nothing to
                pay now.
              </p>
              <h2>
                {total} nights in {months[month]}
              </h2>
              <p>
                {adults} adults · {kids} children
              </p>
              <p>{activities.join(" · ")}</p>
              <Enquiry
                label="Send my trip"
                summary={summary.join(" · ")}
                formId="planner-enquiry"
                draft={draft}
                onDraftChange={setDraft}
                done={() => setSent(true)}
              />
            </>
          )}
        </div>
        <div
          className={
            "trip-visual " + (step === 0 || step === 4 ? "trip-map" : "")
          }
        >
          {step === 0 || step === 4 ? (
            <>
              <div className="map-stops">
                {order
                  .filter((i) => step === 0 || nights[i] > 0)
                  .map((i) => (
                    <button
                      type="button"
                      key={i}
                      data-pin={i}
                      aria-label={
                        short[i] +
                        (nights[i] ? " " + nights[i] : "") +
                        ", choose nights"
                      }
                      onClick={() => {
                        if (step === 4) go(0);
                        setHighlight(i);
                        requestAnimationFrame(() => {
                          document
                            .getElementById("nights-" + i)
                            ?.querySelector<HTMLButtonElement>(
                              "button:not(:disabled)",
                            )
                            ?.focus();
                        });
                      }}
                    >
                      <Photo name={properties[i].photo} sizes="2.5rem" />
                      {short[i]} {nights[i] > 0 && <b>{nights[i]}</b>}
                    </button>
                  ))}
              </div>
              <strong>{total} nights in total</strong>
            </>
          ) : (
            <>
              <Picture
                photo={
                  step === 2
                    ? {
                        hash: "5ddfc4d43ce4e0dcab5b5a10a6caad25bb4d9408",
                        image: "Guests walking to their tent at Lamai",
                      }
                    : {
                        hash: "7feb2c2523eb77479d8f3a84170dd5ec2e9ed3de",
                        image: "Wildebeest crossing the Mara",
                      }
                }
                priority
              />
              {step === 1 && month === 6 && (
                <div className="season-description">
                  <h2>The herds cross the Mara</h2>
                  <p>
                    This is when the wildebeest usually swim the river. Sleep at
                    Lamai, the nearest crossing is under a kilometre away.
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
      <div className="builder-actions">
        {step > 0 && <button onClick={() => go(step - 1)}>← Back</button>}
        {step === 4 && (
          <button
            type="submit"
            className="solid-action planner-submit"
            form="planner-enquiry"
          >
            Send my trip →
          </button>
        )}
        {step < 4 && (
          <button
            className="solid-action"
            disabled={!total}
            data-step-next
            onClick={() => go(step + 1)}
          >
            Next →
          </button>
        )}
      </div>
      {step === 0 && (
        <section className="ask-us">
          <h2>Or just ask us</h2>
          <p>
            Not sure yet? Send us a message and we’ll work out the trip with
            you.
          </p>
          <Action href={whatsApp}>Chat on WhatsApp</Action>
          <dl className="contact-rows">
            <div>
              <dt>Phone</dt>
              <dd>
                <a href="tel:+255742136679">+255 742 136 679</a>
              </dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>
                <a href="mailto:reservations@amanicollections.com">
                  reservations@amanicollections.com
                </a>
              </dd>
            </div>
            <div>
              <dt>Come by</dt>
              <dd>Old Dodoma Road, Mringa, Arusha</dd>
            </div>
          </dl>
        </section>
      )}
      {sent && (
        <Confirmation trip summary={summary} close={() => setSent(false)} />
      )}
    </div>
  );
}
