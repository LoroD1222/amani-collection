"use client";
import { measuredRem, rootFontSize } from "./measure";

import { ViewTransition, useLayoutEffect, useRef, type ReactNode } from "react";

const menuTransition = { "menu-switch": "glass-travel", default: "none" };

export function GlassNavigation({ children }: { children: ReactNode }) {
  const navigation = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const nav = navigation.current;
    if (!nav) return;
    let hovered: HTMLElement | null = null;
    const item = (target: EventTarget | null) =>
      target instanceof HTMLElement &&
      target.parentElement === nav &&
      target.matches("a,button")
        ? target
        : null;
    function position() {
      if (!nav) return;
      const selected =
        nav.querySelector<HTMLElement>('[aria-expanded="true"]') ??
        hovered ??
        item(document.activeElement) ??
        nav.querySelector<HTMLElement>("[aria-current]");
      if (selected && nav.offsetWidth) {
        const root = rootFontSize();
        nav.style.setProperty(
          "--glass-x",
          measuredRem(selected.offsetLeft, root),
        );
        nav.style.setProperty(
          "--glass-width",
          measuredRem(selected.offsetWidth, root),
        );
      }
      nav.toggleAttribute("data-selected", !!selected);
    }
    function point(event: PointerEvent) {
      const target = item(event.target);
      if (target) {
        hovered = target;
        position();
      }
    }
    function leave() {
      hovered = null;
      position();
    }
    function focus() {
      hovered = null;
      position();
    }
    function blur() {
      queueMicrotask(position);
    }
    nav.setAttribute("data-initial", "");
    position();
    nav.querySelector(".glass-indicator")?.getBoundingClientRect();
    nav.removeAttribute("data-initial");
    const observer = new ResizeObserver(position);
    observer.observe(nav);
    for (const child of nav.querySelectorAll("a,button"))
      observer.observe(child);
    const current = new MutationObserver(position);
    current.observe(nav, {
      subtree: true,
      attributes: true,
      attributeFilter: ["aria-current", "aria-expanded"],
    });
    nav.addEventListener("pointerover", point);
    nav.addEventListener("pointerleave", leave);
    nav.addEventListener("focusin", focus);
    nav.addEventListener("focusout", blur);
    position();
    return () => {
      observer.disconnect();
      current.disconnect();
      nav.removeEventListener("pointerover", point);
      nav.removeEventListener("pointerleave", leave);
      nav.removeEventListener("focusin", focus);
      nav.removeEventListener("focusout", blur);
    };
  }, []);

  return (
    <nav ref={navigation} className="glass-navigation" aria-label="Main">
      <ViewTransition
        name="main-menu-pill"
        share={menuTransition}
        default="none"
      >
        <span className="glass-indicator" aria-hidden="true" />
      </ViewTransition>
      {children}
    </nav>
  );
}
