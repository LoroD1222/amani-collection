"use client";
import { PhotoSweep } from "../PhotoSweep";
import { useRef, useState } from "react";
import Link from "next/link";
import { flushSync } from "react-dom";
import { Menu } from "../Hero";
import { properties, regions, whatsApp } from "../content";
import { months } from "../trip";
import { Action, Icon, Photo } from "../Media";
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
function ContactIcon({ kind }: { kind: "phone" | "email" | "place" }) {
  const paths = {
    phone: "M6 3H3c-1 9 9 19 18 18v-5l-5-2-2 3a16 16 0 0 1-7-7l3-2-2-5Z",
    email: "M2 5h20v14H2z M3 6l9 7 9-7",
    place:
      "M12 22s8-8 8-14a8 8 0 0 0-16 0c0 6 8 14 8 14Z M15 8a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  };
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
    >
      <path d={paths[kind]} />
    </svg>
  );
}

// The terrain and its road artwork share a 1440 × 924 coordinate space.
function PlannerRoads({ nights }: { nights: number[] }) {
  const viaLobo = nights[0] || nights[4] || nights[5];
  const viaCrater = viaLobo || nights[1];
  const viaArusha = viaCrater || nights[3];
  const road = [
    "M841 700 837 685 823 682 791 686 776 684",
    viaArusha && "722 677 701 674",
    viaCrater &&
      "678 687 649 694 607 685 590 697 578 711 561 728 532 713 500 679 482 682 463 664 455 662 449 668 427 671 418 662 417 650 388 638 385 616 371 613 358 589",
    viaLobo &&
      "350 571 341 559 315 557 251 527 231 485 215 452 200 421 196 412 209 382 231 376 242 355 257 339 290 311 300 294",
    nights[0] > 0 &&
      "306 264 313 252 295 249 273 234 255 224 225 223 229 200 223 193 238 182",
    nights[1] > 0 && "M358 589 344 596",
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <div aria-hidden="true" className="planner-terrain">
      <svg viewBox="0 0 1440 924" preserveAspectRatio="none">
        {nights.some(Boolean) && (
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={road} stroke="white" strokeWidth="13" />
            <path d={road} stroke="var(--clay)" strokeWidth="6" />
          </g>
        )}
        {[
          [238, 182],
          [300, 294],
          [344, 596],
          [722, 677],
          [776, 682],
        ].map(([x, y]) => (
          <circle
            key={x}
            cx={x}
            cy={y}
            r="10"
            fill="var(--clay)"
            stroke="white"
            strokeWidth="5"
          />
        ))}
      </svg>
      <span className="map-serengeti">Serengeti</span>
      <span className="map-crater">Ngorongoro Crater</span>
      <span className="map-arusha">Arusha</span>
    </div>
  );
}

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
    [sent, setSent] = useState(false),
    [sending, setSending] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const [highlight, setHighlight] = useState(-1);
  const total = nights.reduce((a, b) => a + b, 0);
  const transition = useRef<ViewTransition | null>(null);
  const [draft, setDraft] = useState({ name: "", replyTo: "", message: "" });
  function go(n: number, onChange?: () => void) {
    if (n === step) return;
    const change = () => {
      flushSync(() => setStep(n));
      title.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
      onChange?.();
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
  const nightsLabel = total + (total === 1 ? " night" : " nights");
  const party = [
    adults + (adults === 1 ? " adult" : " adults"),
    ...(kids ? [kids + (kids === 1 ? " child" : " children")] : []),
  ];
  const summary = [
    ...order
      .filter((i) => nights[i])
      .map(
        (i) =>
          short[i] +
          ": " +
          nights[i] +
          (nights[i] === 1 ? " night" : " nights"),
      ),
    months[month],
    ...party,
    ...activities,
  ];
  return (
    <div
      className={"trip-builder trip-step-" + (step + 1)}
      data-audit-section="trip-builder"
    >
      <Menu detail planner />
      <div
        className="step-progress"
        aria-label={"Step " + (step + 1) + " of 5"}
      >
        {steps.map((s, i) => (
          <button
            key={s}
            aria-label={s}
            data-complete={i <= step}
            disabled={i > step || sending}
            aria-current={i === step ? "step" : undefined}
            onClick={() => go(i)}
          >
            {s}
          </button>
        ))}
      </div>
      <div className="builder-grid drift-scene" data-drift-exit={step === 2 ? "panel" : undefined}>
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
                      <small>
                        {regions[properties[i].region]},{" "}
                        {i === 4 || i === 5
                          ? "opening soon"
                          : properties[i].price
                            ? "from $" + properties[i].price
                            : "price on request"}
                      </small>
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
                <p className="planner-total" aria-live="polite">
                  {total} {total === 1 ? "night" : "nights"} in total
                </p>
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
                    className="depth-track"
                    aria-label={w.label}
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
                      className="drift-photo"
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
              <section
                className="planner-details"
                aria-label="Your trip details"
              >
                <h2>
                  {nightsLabel} in {months[month]}
                </h2>
                <p>{party.join(" · ")}</p>
                {activities.length > 0 && (
                  <ul aria-label="Selected activities">
                    {activities.map((activity) => (
                      <li key={activity}>{activity}</li>
                    ))}
                  </ul>
                )}
                <Enquiry
                  label="Send my trip"
                  summary={summary.join(" · ")}
                  formId="planner-enquiry"
                  draft={draft}
                  onDraftChange={setDraft}
                  onPendingChange={setSending}
                  done={() => setSent(true)}
                />
              </section>
            </>
          )}
        </div>
        {step !== 3 && (
          <div
            className={
              "trip-visual " + (step === 0 || step === 4 ? "trip-map" : step === 1 ? "depth-track" : "")
            }
          >
            {step === 0 || step === 4 ? (
              <>
                <PlannerRoads nights={nights} />
                <div className="map-stops">
                  {order
                    .filter((i) => step === 0 || nights[i] > 0)
                    .map((i) => (
                      <button
                        type="button"
                        key={i}
                        data-pin={i}
                        disabled={sending}
                        aria-label={
                          short[i] +
                          (nights[i] ? " " + nights[i] : "") +
                          ", choose nights"
                        }
                        onClick={() => {
                          const focusCounter = () => {
                            setHighlight(i);
                            document
                              .getElementById("nights-" + i)
                              ?.querySelector<HTMLButtonElement>(
                                "button:not(:disabled)",
                              )
                              ?.focus();
                          };
                          if (step === 4) go(0, focusCounter);
                          else focusCounter();
                        }}
                      >
                        <Photo name={properties[i].photo} sizes="2.5rem" />
                        {short[i]} {nights[i] > 0 && <b>{nights[i]}</b>}
                      </button>
                    ))}
                </div>
              </>
            ) : (
              <>
                <PhotoSweep key={step} />
                <Picture
                  className={step === 1 ? "drift-photo" : "drift-art"}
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
                      This is when the wildebeest usually swim the river. Sleep
                      at Lamai, the nearest crossing is under a kilometre away.
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
        )}
        {step === 2 && (
          <Picture
            className="planner-couple drift-art"
            photo={{
              hash: "a6db3f6200f23009ab89437b6a8adc0ba7cfc822",
              image: "",
            }}
            decorative
            priority
          />
        )}
      </div>
      <div className="builder-actions">
        {step > 0 && (
          <button type="button" disabled={sending} onClick={() => go(step - 1)}>
            Back
          </button>
        )}
        <button
          key={step === 4 ? "submit" : "next"}
          type={step === 4 ? "submit" : "button"}
          form={step === 4 ? "planner-enquiry" : undefined}
          className="solid-action planner-forward"
          disabled={!total || sending}
          data-step-next={step < 4 ? "" : undefined}
          onClick={step < 4 ? () => go(step + 1) : undefined}
        >
          <span>
            {step < 4 ? "Next" : sending ? "Checking…" : "Send my trip"}
          </span>
          <i aria-hidden="true">
            <Icon name="arrow" size={22} />
          </i>
        </button>
      </div>
      {step === 0 && (
        <section className="ask-us">
          <div className="planner-contact-intro">
            <h2>Or just ask us</h2>
            <p>
              Not sure yet? Send us a message and we’ll work out the trip with
              you.
            </p>
            <Action href={whatsApp} chat>
              Chat on WhatsApp
            </Action>
          </div>
          <dl className="contact-rows">
            <div>
              <dt>
                <ContactIcon kind="phone" />
                Phone
              </dt>
              <dd>
                <a href="tel:+255742136679">+255 742 136 679</a>
              </dd>
            </div>
            <div>
              <dt>
                <ContactIcon kind="email" />
                Email
              </dt>
              <dd>
                <a href="mailto:reservations@amanicollections.com">
                  reservations@
                  <wbr />
                  amanicollections.com
                </a>
              </dd>
            </div>
            <div>
              <dt>
                <ContactIcon kind="place" />
                Come by
              </dt>
              <dd>
                <Link href="/#locations">Old Dodoma Road, Mringa, Arusha</Link>
              </dd>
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
