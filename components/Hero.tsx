"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Book } from "./rebuild/StayControls";
import { Action, Logo, Photo, Icon } from "./Media";
import { GlassNavigation } from "./GlassNavigation";
import {
  navigation,
  destination,
  properties,
  regions,
  scenes,
  stayUrl,
  whatsApp,
} from "./content";
import { PlanLink, useSelection } from "./Selection";

const phonePlaces = [
  ["Lamai Luxury Camp", "Northern Serengeti, under a kilometre from the Mara."],
  ["Eserian Ngorongoro", "Makarot Hills, an hour from the crater floor."],
  [
    "Amani Safari Lodge",
    "Mringa Coffee Estate, just off the road to the parks.",
  ],
  ["Amani Farmhouse", "Dolly Estate, a golf and wildlife estate near Arusha."],
];
function trackLocation(update: () => void) {
  window.addEventListener("hashchange", update);
  window.addEventListener("popstate", update);
  return () => {
    window.removeEventListener("hashchange", update);
    window.removeEventListener("popstate", update);
  };
}

export function Menu({
  property = "",
  detail = false,
}: {
  property?: string;
  detail?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const staysMenu = useRef<HTMLDialogElement>(null);
  const path = usePathname();
  const hash = useSyncExternalStore(
    trackLocation,
    () => location.hash,
    () => "",
  );
  function links(inMenu = false) {
    return navigation.map(([name, id]) => {
      const href = inMenu && !detail ? "#" + id : destination(id, detail);
      const stay = id === "stays" && path.startsWith("/properties/");
      const current =
        href === path ? "page" : stay || href === hash ? "location" : undefined;
      if (id === "stays")
        return (
          <button
            key={id}
            aria-current={current}
            aria-haspopup="dialog"
            onClick={() => {
              dialog.current?.close();
              staysMenu.current?.showModal();
            }}
          >
            Stays ⌄
          </button>
        );
      if (!inMenu) {
        return (
          <Link
            href={href}
            key={id}
            aria-current={current}
            transitionTypes={["menu-switch"]}
          >
            {name}
          </Link>
        );
      }
      return (
        <a href={href} key={id} aria-current={current}>
          {name}
        </a>
      );
    });
  }
  return (
    <header>
      <dialog ref={staysMenu} className="stays-menu" aria-label="Stays">
        <button
          className="panel-close"
          aria-label="Close stays menu"
          onClick={() => staysMenu.current?.close()}
        >
          ×
        </button>
        <h2>Stays</h2>
        {properties.map((p, i) => (
          <a key={p.slug} href={stayUrl(i)}>
            {p.name}
            <small>{p.area}</small>
          </a>
        ))}
      </dialog>
      <GlassNavigation>{links()}</GlassNavigation>
      <button
        className="menu-toggle"
        aria-label="Menu"
        aria-haspopup="dialog"
        aria-controls="site-menu"
        onClick={() => dialog.current?.showModal()}
      >
        <span>Menu</span>
      </button>
      <a href={detail ? "/" : "#home"} className="brand">
        <Logo />
      </a>
      {detail ? (
        <Action
          href="/plan-your-trip"
          current={path === "/your-route" ? "location" : undefined}
        >
          Plan your trip
        </Action>
      ) : (
        <PlanLink property={property} />
      )}
      <dialog
        id="site-menu"
        ref={dialog}
        className="menu"
        aria-label="Navigation"
      >
        <div className="phone-only">
          <Logo />
        </div>
        <button
          className="close"
          aria-label="Close navigation"
          onClick={() => dialog.current?.close()}
        >
          ×
        </button>
        <nav
          onClick={(e) => {
            const link = (e.target as HTMLElement).closest("a");
            if (!link) return;
            dialog.current?.close();
            if (link.getAttribute("href")?.startsWith("#")) {
              const section = document.getElementById(link.hash.slice(1));
              if (section) {
                section.tabIndex = -1;
                section.focus({ preventScroll: true });
              }
            }
          }}
          aria-label="Mobile"
        >
          {links(true)}
          <a className="wide-only" href={detail ? "/#locations" : "#locations"}>
            Find your way
          </a>
          <a
            href={detail ? "/#ready-made-safaris" : "#ready-made-safaris"}
            aria-current={
              hash === "#ready-made-safaris" ? "location" : undefined
            }
          >
            Safaris
          </a>
          <a
            className="wide-only"
            href={detail ? "/#find-your-room" : "#find-your-room"}
          >
            Find your room
          </a>
          <a className="wide-only" href={detail ? "/#reviews" : "#reviews"}>
            Reviews
          </a>
          <a
            href={detail ? "/contact#questions" : "#questions"}
            aria-current={
              path === "/contact"
                ? "page"
                : hash === "#questions"
                  ? "location"
                  : undefined
            }
          >
            Questions
          </a>
          {detail ? (
            <Action
              href="/plan-your-trip"
              current={path === "/your-route" ? "location" : undefined}
            >
              Plan your trip
            </Action>
          ) : (
            <PlanLink property={property} />
          )}
        </nav>
      </dialog>
    </header>
  );
}

export function QuickActions({ booking = false }: { booking?: boolean } = {}) {
  return (
    <nav aria-label="Quick actions" className="bottom-bar phone-only">
      {booking ? <Book /> : <PlanLink />}
      <a href={whatsApp} aria-label="Chat on WhatsApp">
        <Icon name="chat" />
      </a>
      <button
        aria-label="Open menu"
        aria-haspopup="dialog"
        aria-controls="site-menu"
        onClick={() =>
          document.querySelector<HTMLDialogElement>("#site-menu")?.showModal()
        }
      >
        <Icon name="phone-menu" />
      </button>
    </nav>
  );
}
export default function Hero() {
  const [active, setActive] = useState(0);
  const [play, setPlay] = useState(false);
  const [manual, setManual] = useState(false);
  const { choose } = useSelection();
  const heroRef = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const el = heroRef.current;
    if (!el) return;
    const observer = new IntersectionObserver((entries) =>
      setVisible(entries[0].isIntersecting),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const scene = scenes[active];
  const property = properties[scene.property].name;
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPlay(!media.matches && !document.hidden);
    update();
    media.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      media.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  useEffect(() => {
    if (!play || manual || !visible) return;
    const timer = setTimeout(
      () => setActive((i) => (i + 1) % scenes.length),
      matchMedia("(max-width: 700px)").matches ? 6000 : 7000,
    );
    return () => clearTimeout(timer);
  }, [play, manual, active, visible]);
  function select(i: number) {
    setActive(i);
    setManual(true);
    choose(properties[scenes[i].property].name);
  }
  return (
    <section
      ref={heroRef}
      id="home"
      aria-label="Amani Collection"
      data-audit-section="hero"
      className="hero ink"
    >
      <div className={"stage" + (manual ? " paused" : "")}>
        <Menu property={property} />
        {scenes.map(({ photo, title }, i) => (
          <div
            aria-hidden={i !== active}
            className={"scene " + photo + (i === active ? " current" : "")}
            key={photo}
          >
            {i !== 1 && (
              <div className="sky">
                <Photo
                  name={photo}
                  sizes="(max-width:700px) 992px,112vw"
                  priority={i === 0}
                />
              </div>
            )}
            <Photo
              name={i === 1 ? "eserian-mobile" : photo}
              className="land"
              sizes={
                i === 1
                  ? "(max-width:700px) 1152px,100vw"
                  : "(max-width:700px) 992px,112vw"
              }
              priority={i === 0}
            />
            <div className="grade" />
            {i === active ? (
              <h1 data-audit="hero-title" className="headline">
                {i === 0 ? (
                  <>
                    Wake up <span className="hero-line">by the Mara</span>
                  </>
                ) : i === 3 ? (
                  <>
                    Wake up <span className="hero-line">on the estate</span>
                  </>
                ) : (
                  title
                )}
              </h1>
            ) : (
              <div className="headline">{title}</div>
            )}
            {i !== 1 && (
              <div className="front">
                <Photo
                  name={photo}
                  className="land"
                  sizes="(max-width:700px) 992px,112vw"
                  priority={i === 0}
                />
                <div className="grade" />
              </div>
            )}
          </div>
        ))}
        <div className="hero-bottom row">
          <div className="place" aria-live={manual ? "polite" : "off"}>
            <Icon name={scene.photo + "-map"} size={112} />
            <div>
              <h2 className="subtitle">
                <span className="wide-only">{scene.location}</span>
                <span className="phone-only">{phonePlaces[active][0]}</span>
              </h2>
              <p>
                <span className="wide-only">
                  {scene.copy} One of six Amani lodges and camps in Tanzania.
                </span>
                <span className="phone-only">{phonePlaces[active][1]}</span>
              </p>
            </div>
          </div>
          <div className="actions">
            <Action
              href="#stays"
              audit="hero-stays-cta"
              onClick={() => choose(property)}
            >
              See the stays
            </Action>
            <Action href={whatsApp} chat tone="light">
              Chat on WhatsApp
            </Action>
          </div>
        </div>
      </div>
      <div
        className="picker"
        onFocus={() => setManual(true)}
        role="group"
        aria-label="Featured stays"
      >
        {scenes.map(({ photo, label, property }, i) => (
          <button
            key={photo}
            data-audit={"hero-" + photo}
            aria-pressed={active === i}
            onClick={() => select(i)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                const next = (i + (e.key === "ArrowRight" ? 1 : 3)) % 4;
                select(next);
                e.currentTarget.parentElement
                  ?.querySelectorAll("button")
                  [next]?.focus();
              }
            }}
          >
            {i === 1 && (
              <Photo name="sunset" className="phone-only" sizes="60px" />
            )}
            <Photo
              className={i === 1 ? "wide-only" : ""}
              name={i === 1 ? "eserian-picker" : photo}
              sizes="60px"
            />
            <span>
              {label}
              <small>{regions[properties[property].region]}</small>
            </span>
          </button>
        ))}
        {([4, 5] as const).map((i) => (
          <a
            key={i}
            href={stayUrl(i)}
            onClick={() => choose(properties[i].name)}
          >
            <Photo name={properties[i].photo} sizes="60px" />
            <span>
              {i === 4 ? "Lobo Lodge" : "Lobo Camp"}
              <small>Opens Dec 2026</small>
            </span>
          </a>
        ))}
      </div>
      <button
        className="play"
        aria-label={manual || !play ? "Play slideshow" : "Pause slideshow"}
        onClick={() => {
          setManual(!manual && play);
          setPlay(true);
        }}
      >
        <span aria-hidden="true">{manual || !play ? "▶" : "Ⅱ"}</span>
      </button>
    </section>
  );
}
