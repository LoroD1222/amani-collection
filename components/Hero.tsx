"use client";
import { measuredRem } from "./measure";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Book } from "./rebuild/StayControls";
import { Action, Logo, Photo, Icon } from "./Media";
import { Picture } from "./rebuild/Picture";
import { HeroSource } from "./rebuild/HeroSource";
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
  loboCampPhoto,
} from "./content";
import { PlanLink, useSelection } from "./Selection";

const headerNavigation = [["Home", "home"], ...navigation];

const lamaiHero = {
  hash: getArt("amani-lamai-luxury-camp").desktop.photo,
  image: "",
};
const homeHeroPhotos = {
  lamai: lamaiHero.hash,
  eserian: getArt("eserian-ngorongoro").desktop.photo,
  lodge: getArt("amani-safari-lodge").mobile.photo,
  estate: "2da8a73f",
};
const heroRotationDelay = 8000;
type ScenePhotoName = (typeof scenes)[number]["photo"];

function ScenePhoto({
  scene,
  className,
}: {
  scene: ScenePhotoName;
  className?: string;
}) {
  if (scene === "lobo-lodge" || scene === "lobo-camp") {
    const art = getArt(scene === "lobo-lodge" ? "lobo-luxury-lodge" : scene);
    return (
      <picture>
        <HeroSource
          photo={art.mobile.photo}
          sizes={art.mobile.photoSize}
          media="(max-width:43.75rem)"
        />
        <HeroSource photo={art.desktop.photo} sizes="100vw" />
        <Picture
          photo={{ hash: art.desktop.photo, image: "" }}
          className={className}
          sizes="100vw"
          loading="eager"
        />
      </picture>
    );
  }
  const sizes = scene === "lamai"
    ? "(max-width:43.75rem) 35rem,100vw"
    : scene === "eserian"
      ? "(max-width:43.75rem) 72rem,100vw"
      : "(max-width:43.75rem) 62rem,112vw";
  return (
    <picture>
      <HeroSource photo={homeHeroPhotos[scene]} sizes={sizes} />
      {scene === "lamai" ? (
        <Picture photo={lamaiHero} className={className} sizes={sizes} priority />
      ) : (
        <Photo
          name={scene === "eserian" ? "eserian-mobile" : scene}
          className={className}
          sizes={sizes}
          eager
        />
      )}
    </picture>
  );
}

function SceneTitle({ title, index, active }: { title: string; index: number; active: boolean }) {
  const Heading = active ? "h1" : "div";
  return (
    <Heading className="headline" data-audit={active ? "hero-title" : undefined}>
      <span className="hero-title-reveal">
        {index === 0 || index === 3 ? (
          <>Wake up <span className="hero-line">{index === 0 ? "by the Mara" : "on the estate"}</span></>
        ) : title}
      </span>
    </Heading>
  );
}

const phonePlaces = [
  ["Lamai Luxury Camp", "Northern Serengeti, under a kilometre from the Mara."],
  ["Eserian Ngorongoro", "Makarot Hills, an hour from the crater floor."],
  [
    "Amani Safari Lodge",
    "Mringa Coffee Estate, just off the road to the parks.",
  ],
  ["Amani Farmhouse", "Dolly Estate, a golf and wildlife estate near Arusha."],
  [properties[4].name, properties[4].area + ". Artist’s impression."],
  [properties[5].name, properties[5].area + ". Artist’s impression."],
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
  const plannerHref = property ? "/plan-your-trip?stay=" + encodeURIComponent(property) : "/plan-your-trip";
  const hash = useSyncExternalStore(
    trackLocation,
    () => location.hash,
    () => "",
  );
  function links(inMenu = false) {
    return headerNavigation.map(([name, id]) => {
      const home = id === "home";
      const href = home ? (path === "/" ? "#home" : "/") : destination(id, detail);
      const stay = id === "stays" && path.startsWith("/properties/");
      const currentPage = href === path || (home && path === "/" && hash !== "#stays");
      const current =
        currentPage ? "page" : stay || href === hash ? "location" : undefined;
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
          href={plannerHref}
          current={path === "/plan-your-trip" ? "page" : undefined}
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
              href="/contact#questions"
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
              href={plannerHref}
              current={path === "/plan-your-trip" ? "page" : undefined}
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
    const stayHero = bar.parentElement?.querySelector(".new-stay > .stay-hero");
    const map = bar.parentElement?.querySelector(".new-stay .arrival-map");
    const updatePlacement = () => {
      if (stayHero) {
        bar.toggleAttribute("data-past-stay-hero", stayHero.getBoundingClientRect().bottom <= 0);
      }
      if (map) {
        const { top, bottom } = map.getBoundingClientRect();
        const barTop = innerHeight - bar.offsetHeight;
        bar.toggleAttribute("data-over-map", top < barTop && bottom > barTop);
      }
    };
    // Measure from the last turning point so slow swipes count and finger jitter doesn't.
    let turningPoint = 0;
    let tucked = false;
    function onScroll() {
      updatePlacement();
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
      updatePlacement();
    }
    function sync() {
      reset();
      window.removeEventListener("scroll", onScroll);
      if (mobile.matches) window.addEventListener("scroll", onScroll, { passive: true });
    }
    sync();
    mobile.addEventListener("change", sync);
    window.addEventListener("resize", reset);
    window.addEventListener("pageshow", reset);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", reset);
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
  const [selection, setSelection] = useState({ index: 0, manual: false });
  const { index: active, manual } = selection;
  const [prepared, setPrepared] = useState([0]);
  function prepare(index: number) {
    setPrepared((previous) => previous.includes(index) ? previous : [...previous, index]);
  }
  const [play, setPlay] = useState(false);
  const [keyboardFocus, setKeyboardFocus] = useState(false);
  const { choose } = useSelection();
  const heroRef = useRef<HTMLElement>(null);
  const [heroVisible, setHeroVisible] = useState(false);
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;
    const observer = new IntersectionObserver((entries) =>
      setHeroVisible(entries[0].isIntersecting),
    );
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);
  const scene = scenes[active];
  const illustration = "illustration" in scene;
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
    if (!play || keyboardFocus || !heroVisible) return;
    const next = (selection.index + 1) % scenes.length;
    const warmup = setTimeout(() => prepare(next), heroRotationDelay / 2);
    let advance = setTimeout(rotate, heroRotationDelay);
    function rotate() {
      if (document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      if (document.querySelector("dialog[open]")) {
        advance = setTimeout(rotate, heroRotationDelay);
        return;
      }
      setSelection({ index: next, manual: false });
    }
    return () => {
      clearTimeout(warmup);
      clearTimeout(advance);
    };
  }, [play, keyboardFocus, selection, heroVisible]);
  function select(i: number) {
    prepare(i);
    setSelection({ index: i, manual: true });
    choose(properties[scenes[i].property].name);
  }
  return (
    <section
      ref={heroRef}
      id="home"
      aria-label="Amani Collection"
      data-audit-section="hero"
      className="hero ink handoff-out"
      onFocus={(e) => setKeyboardFocus(e.target.matches(":focus-visible"))}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setKeyboardFocus(false);
      }}
    >
      <div className={"stage" + (manual ? " paused" : "")}>
        <Menu property={property} />
        <div className="hero-scenery">
          {scenes.map(({ photo, title }, i) => (active === i || prepared.includes(i)) && (
            <div
              aria-hidden={i !== active}
              className={"scene " + photo + (i === active ? " current" : "")}
              key={photo}
            >
              {(photo === "lodge" || photo === "estate") && (
                <div className="sky hero-art">
                  <ScenePhoto scene={photo} />
                </div>
              )}
              <ScenePhoto scene={photo} className="land hero-art" />
              <div className="grade hero-art" />
              <SceneTitle title={title} index={i} active={i === active} />
              {(photo === "lamai" || photo === "lodge" || photo === "estate") && (
                <div className="front hero-art">
                  <ScenePhoto scene={photo} className="land" />
                  <div className="grade" />
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="hero-bottom row">
          <div className="place" aria-live={manual ? "polite" : "off"}>
            <Icon name={illustration ? "lobo-lodge/location" : scene.photo + "-map"} size={112} />
            <div>
              <h2 className="subtitle">
                <span className="wide-only">{scene.location}</span>
                <span className="phone-only">{phonePlaces[active][0]}</span>
              </h2>
              <p>
                <span className="wide-only">
                  {scene.copy} {illustration ? "Artist’s impression." : "One of six Amani lodges and camps in Tanzania."}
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
                e.preventDefault();
                const step = e.key === "ArrowRight" ? 1 : -1;
                const next = (i + step + scenes.length) % scenes.length;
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
            ) : photo === "lobo-camp" ? (
              <Picture photo={loboCampPhoto} decorative className="photo" sizes="3.75rem" />
            ) : (
              <Photo
                className={i === 1 ? "wide-only" : ""}
                name={i === 1 ? "eserian-picker" : photo === "lobo-lodge" ? properties[property].photo : photo}
                sizes="3.75rem"
              />
            )}
            <span>
              {label}
              <small>{property >= 4 ? "Ask about dates" : regions[properties[property].region]}</small>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
