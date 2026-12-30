"use client";
import { measuredRem, rootFontSize } from "./measure";

import { ViewTransition, useLayoutEffect, useRef, type ReactNode } from "react";

const menuTransition = { "menu-switch": "glass-travel", default: "none" };

export function GlassNavigation({ children }: { children: ReactNode }) {
  const navigation = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const nav = navigation.current;
    if (!nav) return;
    const items = [...nav.querySelectorAll<HTMLElement>(":scope > :is(a,button)")];
    let hovered = matchMedia("(hover: hover)").matches
      ? items.find((item) => item.matches(":hover")) ?? null
      : null;

    function position() {
      if (!nav) return;
      if (hovered) {
        const root = rootFontSize();
        nav.style.setProperty("--glass-x", measuredRem(hovered.offsetLeft, root));
        nav.style.setProperty("--glass-width", measuredRem(hovered.offsetWidth, root));
      }
      nav.toggleAttribute("data-hovered", !!hovered);
    }
    function point(event: PointerEvent) {
      hovered = event.pointerType !== "touch"
        ? items.find((item) => event.target instanceof Node && item.contains(event.target)) ?? null
        : null;
      position();
    }
    function leave() {
      hovered = null;
      position();
    }
    position();
    const observer = new ResizeObserver(position);
    observer.observe(nav);
    items.forEach((item) => observer.observe(item));
    nav.addEventListener("pointerover", point);
    nav.addEventListener("pointerleave", leave);
    nav.addEventListener("pointercancel", leave);
    return () => {
      observer.disconnect();
      nav.removeEventListener("pointerover", point);
      nav.removeEventListener("pointerleave", leave);
      nav.removeEventListener("pointercancel", leave);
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
