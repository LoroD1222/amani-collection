"use client";
import { useEffect, useRef, useState } from "react";
import { Action, Logo, Photo, Icon } from "./Media";
import {
  navigation,
  properties,
  regions,
  scenes,
  stayUrl,
  whatsApp,
} from "./content";
import { PlanLink, useSelection } from "./Selection";

function Menu({ property }: { property: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { choose } = useSelection();
  const links = navigation.map(([name, id]) => (
    <a href={"#" + id} key={id}>
      {name}
    </a>
  ));
  return (
    <header>
      <nav aria-label="Main">{links}</nav>
      <button
        className="menu-toggle"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        Menu
      </button>
      <a href="#home" className="brand">
        <Logo />
      </a>
      <PlanLink property={property} />
      <dialog ref={dialog} className="menu" aria-label="Navigation">
        <button
          className="close"
          aria-label="Close navigation"
          onClick={() => dialog.current?.close()}
        >
          ×
        </button>
        <nav
          onClick={(e) => {
            if ((e.target as HTMLElement).closest("a")) dialog.current?.close();
          }}
          aria-label="Mobile"
        >
          {links}
          <a href="#locations">Find your way</a>
          <a href="#ready-made-safaris">Safaris</a>
          <a href="#find-your-room">Find your room</a>
          <a href="#reviews">Reviews</a>
          <a href="#questions">Questions</a>
          <a href="#plan-your-trip" onClick={() => choose(property)}>
            Plan your trip
          </a>
        </nav>
      </dialog>
    </header>
  );
}

export default function Hero() {
  const [active, setActive] = useState(0);
  const [play, setPlay] = useState(false);
  const [manual, setManual] = useState(false);
  const { choose } = useSelection();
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
    if (!play || manual) return;
    const timer = setTimeout(
      () => setActive((i) => (i + 1) % scenes.length),
      7000,
    );
    return () => clearTimeout(timer);
  }, [play, manual, active]);
  function select(i: number) {
    setActive(i);
    setManual(true);
    choose(properties[scenes[i].property].name);
  }
  return (
    <section
      id="home"
      aria-label="Amani Collection"
      data-audit-section="hero"
      className="hero ink"
    >
      <div className="stage">
        <Menu property={property} />
        {scenes.map(({ photo, title }, i) => (
          <div
            aria-hidden={i !== active}
            className={"scene " + photo + (i === active ? " current" : "")}
            key={photo}
          >
            <div className="sky">
              <Photo name={photo} priority={i === 0} />
            </div>
            <Photo
              name={photo}
              className="land"
              sizes="112vw"
              priority={i === 0}
            />
            <div className="grade" />
            {i === active ? (
              <h1 data-audit="hero-title" className="headline">
                {title}
              </h1>
            ) : (
              <div className="headline">{title}</div>
            )}
            <div className="front">
              <Photo
                name={photo}
                className="land"
                sizes="112vw"
                priority={i === 0}
              />
              <div className="grade" />
            </div>
          </div>
        ))}
        <div className="hero-bottom row">
          <div className="place" aria-live={manual ? "polite" : "off"}>
            <Icon name={scene.photo + "-map"} size={112} />
            <div>
              <h2 className="subtitle">{scene.location}</h2>
              <p>{scene.copy} One of six Amani lodges and camps in Tanzania.</p>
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
            <Photo name={i === 1 ? "eserian-picker" : photo} sizes="60px" />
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
