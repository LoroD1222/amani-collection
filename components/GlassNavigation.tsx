"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

const transferKey = "amani.nav-glass";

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
        hovered ??
        item(document.activeElement) ??
        nav.querySelector<HTMLElement>("[aria-current]");
      if (selected && nav.offsetWidth) {
        nav.style.setProperty("--glass-x", selected.offsetLeft + "px");
        nav.style.setProperty("--glass-width", selected.offsetWidth + "px");
      }
      nav.toggleAttribute("data-selected", !!selected);
    }
    function point(event: PointerEvent) {
      hovered = item(event.target);
      position();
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
    function remember(event: MouseEvent) {
      const link = item(event.target);
      if (
        !(link instanceof HTMLAnchorElement) ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        !nav
      )
        return;
      const rendered = getComputedStyle(nav, "::after");
      try {
        sessionStorage.setItem(
          transferKey,
          JSON.stringify({
            destination: link.href,
            time: Date.now(),
            x: new DOMMatrixReadOnly(rendered.transform).m41,
            width: parseFloat(rendered.width),
          }),
        );
      } catch {
        /* The effect also works when storage is unavailable. */
      }
    }
    nav.setAttribute("data-initial", "");
    position();
    try {
      const previous = JSON.parse(
        sessionStorage.getItem(transferKey) || "null",
      );
      sessionStorage.removeItem(transferKey);
      if (
        previous?.destination === location.href &&
        Date.now() - previous.time < 5000 &&
        Number.isFinite(previous.x) &&
        previous.width > 0
      ) {
        nav.style.setProperty("--glass-x", previous.x + "px");
        nav.style.setProperty("--glass-width", previous.width + "px");
      }
    } catch {
      /* A direct visit starts at the current destination. */
    }
    // Commit the incoming pill position before starting the destination transition.
    getComputedStyle(nav, "::after").getPropertyValue("transform");
    nav.removeAttribute("data-initial");
    const observer = new ResizeObserver(position);
    observer.observe(nav);
    for (const child of nav.querySelectorAll("a,button"))
      observer.observe(child);
    const current = new MutationObserver(position);
    current.observe(nav, {
      subtree: true,
      attributes: true,
      attributeFilter: ["aria-current"],
    });
    nav.addEventListener("pointerover", point);
    nav.addEventListener("pointerleave", leave);
    nav.addEventListener("focusin", focus);
    nav.addEventListener("focusout", blur);
    nav.addEventListener("click", remember);
    position();
    return () => {
      observer.disconnect();
      current.disconnect();
      nav.removeEventListener("pointerover", point);
      nav.removeEventListener("pointerleave", leave);
      nav.removeEventListener("focusin", focus);
      nav.removeEventListener("focusout", blur);
      nav.removeEventListener("click", remember);
    };
  }, []);

  return (
    <nav ref={navigation} className="glass-navigation" aria-label="Main">
      {children}
    </nav>
  );
}
