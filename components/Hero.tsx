"use client";
import { measuredRem } from "./measure";
import media from "./media.json";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Book } from "./rebuild/StayControls";
import { Action, Logo, Photo, Icon } from "./Media";
import { Picture } from "./rebuild/Picture";
import { getArt } from "./rebuild/StayArt";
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

const lamaiHero = {
  hash: getArt("amani-lamai-luxury-camp").desktop.photo,
  image: "",
};
const framedHero = "(max-width: 43.75rem), (hover: none) and (pointer: coarse)";
function LamaiLandscape({ priority = false }: { priority?: boolean }) {
  return (
    <picture>
      <source
        media={framedHero}
        srcSet={media.lamai.widths.map((w) => `/media/lamai-${w}.webp ${w}w`).join(", ")}
        sizes="100vw"
      />
      <Picture photo={lamaiHero} className="land" priority={priority} />
    </picture>
  );
}
const loboCamp = {
  hash: "f27e68aa0a66d4546dbf8982ab0c296db10532be",
  image: "",
};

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

function StayChoices({ path }: { path: string }) {
  return (
    <ul className="nav-stay-list">
      {properties.map((p, index) => (
        <li key={p.id}>
          <a
            href={stayUrl(index)}
            aria-current={path === stayUrl(index) ? "page" : undefined}
          >
            <Photo name={p.photo} sizes="3.25rem" />
            <span>
              <strong>{p.name}</strong>
              <small>{p.area}</small>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

export function Menu({
  property = "",
  detail = false,
  planner = false,
}: {
  property?: string;
  detail?: boolean;
  planner?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const staysMenu = useRef<HTMLDivElement>(null);
  const staysTrigger = useRef<HTMLButtonElement>(null);
  const drawerStaysTrigger = useRef<HTMLButtonElement>(null);
  const [showStays, setShowStays] = useState(false);
  const [expanded, setExpanded] = useState(false);
  function placeStays() {
    const trigger = staysTrigger.current;
    const panel = staysMenu.current;
    if (!trigger || !panel) return;
    const rect = trigger.getBoundingClientRect();
    if (!rect.width || rect.bottom <= 0) {
      panel.hidePopover();
      return;
    }
    panel.style.setProperty("--stays-left", measuredRem(rect.left));
    panel.style.setProperty(
      "--stays-top",
      "calc(" + measuredRem(rect.bottom) + " + 0.75rem)",
    );
  }
  useEffect(() => {
    if (!showStays) return;
    window.addEventListener("resize", placeStays);
    window.addEventListener("scroll", placeStays, { passive: true });
    return () => {
      window.removeEventListener("resize", placeStays);
      window.removeEventListener("scroll", placeStays);
    };
  }, [showStays]);
  useEffect(() => {
    const wide = matchMedia("(min-width: 60.0625rem)");
    const closeDrawer = () => {
      if (wide.matches) dialog.current?.close();
    };
    wide.addEventListener("change", closeDrawer);
    return () => wide.removeEventListener("change", closeDrawer);
  }, []);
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
      if (id === "stays") {
        const label = (
          <>
            Stays
            <span className="nav-chevron" aria-hidden="true" />
          </>
        );
        if (inMenu)
          return (
            <div className="drawer-stays" key={id}>
              <button
                type="button"
                ref={drawerStaysTrigger}
                aria-current={current}
                aria-expanded={expanded}
                aria-controls="drawer-stay-list"
                onClick={() => setExpanded(!expanded)}
              >
                {label}
              </button>
              <div id="drawer-stay-list" hidden={!expanded}>
                <StayChoices path={path} />
              </div>
            </div>
          );
        return (
          <button
            type="button"
            key={id}
            ref={staysTrigger}
            className="stays-trigger"
            aria-current={current}
            aria-haspopup="dialog"
            aria-expanded={showStays}
            aria-controls="stays-popover"
            popoverTarget="stays-popover"
            onClick={placeStays}
          >
            {label}
          </button>
        );
      }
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
      <div
        id="stays-popover"
        role="dialog"
        ref={staysMenu}
        popover="auto"
        aria-label="Stays"
        onToggle={(e) => {
          const open = e.newState === "open";
          setShowStays(open);
          if (open && staysTrigger.current?.matches(":focus-visible"))
            staysMenu.current?.querySelector<HTMLAnchorElement>("a")?.focus();
        }}
      >
        <StayChoices path={path} />
      </div>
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
      {planner ? (
        <Action href={whatsApp} tone="dark" chat>Chat on WhatsApp</Action>
      ) : detail ? (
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
        onClose={() => setExpanded(false)}
        onCancel={(event) => {
          if (expanded) {
            event.preventDefault();
            setExpanded(false);
            drawerStaysTrigger.current?.focus();
          }
        }}
        onClick={(event) => {
          if (event.target !== event.currentTarget) return;
          const r = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < r.left ||
            event.clientX > r.right ||
            event.clientY < r.top ||
            event.clientY > r.bottom
          )
            dialog.current?.close();
        }}
      >
        <div className="drawer-top">
          <Logo />
          <button
            type="button"
            className="drawer-close"
            aria-label="Close navigation"
            onClick={() => dialog.current?.close()}
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>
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
          <div className="drawer-primary">{links(true)}</div>
          <div className="drawer-secondary">
            <a
              className="wide-only"
              href={detail ? "/#locations" : "#locations"}
            >
              Find your way
            </a>
            <a
              href="/safaris"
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
          </div>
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

export function QuickActions({
  booking = false,
  bookingLabel,
}: { booking?: boolean; bookingLabel?: string } = {}) {
  const barRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const mobile = matchMedia("(max-width: 43.75rem)");
    // Measure from the last turning point so slow swipes count and finger jitter doesn't.
    let turningPoint = 0;
    let tucked = false;
    function onScroll() {
      const root = document.documentElement;
      const y = Math.max(0, Math.min(scrollY, root.scrollHeight - root.clientHeight));
      turningPoint = tucked ? Math.max(turningPoint, y) : Math.min(turningPoint, y);
      const next = tucked ? y > 0 && turningPoint - y < 12 : y - turningPoint >= 32;
      if (next === tucked) return;
      tucked = next;
      turningPoint = y;
      bar?.toggleAttribute("data-tucked", tucked);
    }
    function reset() {
      tucked = false;
      turningPoint = Math.max(0, scrollY);
      bar?.removeAttribute("data-tucked");
    }
    function sync() {
      reset();
      window.removeEventListener("scroll", onScroll);
      if (mobile.matches) window.addEventListener("scroll", onScroll, { passive: true });
    }
    sync();
    mobile.addEventListener("change", sync);
    window.addEventListener("pageshow", reset);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pageshow", reset);
      mobile.removeEventListener("change", sync);
    };
  }, []);
  return (
    <nav ref={barRef} aria-label="Quick actions" className="bottom-bar phone-only">
      {booking ? <Book label={bookingLabel} /> : <PlanLink />}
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
  const [prepared, setPrepared] = useState([0]);
  function prepare(index: number) {
    setPrepared((previous) => previous.includes(index) ? previous : [...previous, index]);
  }
  const [play, setPlay] = useState(false);
  const [manual, setManual] = useState(false);
  const { choose } = useSelection();
  const heroRef = useRef<HTMLElement>(null);
  const sceneryRef = useRef<HTMLDivElement>(null);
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
    const next = (active + 1) % scenes.length;
    const duration = matchMedia("(max-width: 43.75rem)").matches ? 6000 : 7000;
    const warmup = setTimeout(() => prepare(next), duration / 2);
    const advance = setTimeout(() => setActive(next), duration);
    return () => {
      clearTimeout(warmup);
      clearTimeout(advance);
    };
  }, [play, manual, active, visible]);
  useEffect(() => {
    if (!visible || !play) return;
    if (
      CSS.supports("animation-timeline: view()") &&
      CSS.supports("animation-range: exit-crossing 0% exit-crossing 100%")
    )
      return;

    const scenery = sceneryRef.current;
    const stage = scenery?.parentElement;
    if (!scenery || !stage) return;

    // Older browsers sample the visible stage once per scroll frame.
    let frame = 0;
    const paint = () => {
      frame = 0;
      const { top, height } = stage.getBoundingClientRect();
      if (matchMedia(framedHero).matches) {
        scenery.style.removeProperty("transform");
        scenery.style.removeProperty("--title-drift");
        return;
      }
      const distance = Math.min(height, Math.max(0, -top));
      scenery.style.transform = `translateY(${distance * 0.68}px)`;
      scenery.style.setProperty(
        "--title-drift",
        `${-Math.min(distance * 0.52, height * 0.26)}px`,
      );
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };
    paint();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      scenery.style.removeProperty("transform");
      scenery.style.removeProperty("--title-drift");
    };
  }, [visible, play]);
  useEffect(() => {
    if (!visible || !play || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const stage = sceneryRef.current?.parentElement;
    const scene = stage?.querySelector<HTMLElement>(".scene.current");
    const title = scene?.querySelector<HTMLElement>(".headline");
    if (!stage || !scene || !title) return;

    let frame = 0;
    let x = 0;
    let y = 0;
    const pan = () => {
      frame = 0;
      const bounds = stage.getBoundingClientRect();
      const across = (x - bounds.left) / bounds.width - 0.5;
      const down = (y - bounds.top) / bounds.height - 0.5;
      scene.style.translate = `${across * 2.6}% ${down * 2.6}%`;
      title.style.translate = `${-across * 5}% ${-down * 32}px`;
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType === "touch" || matchMedia(framedHero).matches) return;
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = requestAnimationFrame(pan);
    };
    const reset = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      scene.style.removeProperty("translate");
      title.style.removeProperty("translate");
    };
    stage.addEventListener("pointermove", move, { passive: true });
    stage.addEventListener("pointerleave", reset);
    return () => {
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerleave", reset);
      reset();
    };
  }, [active, visible, play]);
  function select(i: number) {
    prepare(i);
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
        <div className="hero-scenery" ref={sceneryRef}>
          {scenes.map(({ photo, title }, i) => (active === i || prepared.includes(i)) && (
            <div
              aria-hidden={i !== active}
              className={"scene " + photo + (i === active ? " current" : "")}
              key={photo}
            >
              {i > 1 && (
                <div className="sky">
                  <Photo
                    name={photo}
                    sizes="(max-width:43.75rem) 100vw,112vw"
                  />
                </div>
              )}
              {i === 0 ? (
                <LamaiLandscape priority />
              ) : (
                <Photo
                  name={i === 1 ? "eserian-mobile" : photo}
                  className="land"
                  sizes={
                    i === 1
                      ? "100vw"
                      : "(max-width:43.75rem) 100vw,112vw"
                  }
                />
              )}
              <div className="grade" />
              {i === active ? (
                <h1 data-audit="hero-title" className="headline">
                  <span className="hero-title-reveal">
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
                  </span>
                </h1>
              ) : (
                <div className="headline">{title}</div>
              )}
              {i !== 1 && (
                <div className="front">
                  {i === 0 ? (
                    <LamaiLandscape priority />
                  ) : (
                    <Photo
                      name={photo}
                      className="land"
                      sizes="(max-width:43.75rem) 100vw,112vw"
                    />
                  )}
                  <div className="grade" />
                </div>
              )}
            </div>
          ))}
        </div>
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
              <Photo name="sunset" className="phone-only" sizes="3.75rem" />
            )}
            {i === 0 ? (
              <Picture photo={lamaiHero} className="photo" sizes="3.75rem" />
            ) : (
              <Photo
                className={i === 1 ? "wide-only" : ""}
                name={i === 1 ? "eserian-picker" : photo}
                sizes="3.75rem"
              />
            )}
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
            {i === 5 ? (
              <Picture photo={loboCamp} className="photo" sizes="3.75rem" />
            ) : (
              <Photo name={properties[i].photo} sizes="3.75rem" />
            )}
            <span>
              {i === 4 ? "Lobo Lodge" : "Lobo Camp"}
              <small>Opens Dec 2026</small>
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}
