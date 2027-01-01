"use client";

import { measuredRem, rootFontSize } from "../measure";
import { useEffect, useRef, type ReactNode } from "react";

export function SectionTabs({ children }: { children: ReactNode }) {
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const items = Array.from(
      nav.querySelectorAll<HTMLAnchorElement>("a[href^='#']"),
    ).flatMap((link) => {
      const section = document.getElementById(link.hash.slice(1));
      return section ? [{ link, section }] : [];
    });
    if (!items.length) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const phone = window.matchMedia("(max-width: 43.75rem)");
    const parent = nav.parentElement;
    let frame = 0;
    let previous: HTMLAnchorElement | undefined;
    let needsLayout = true;
    let root = rootFontSize();

    function update() {
      frame = 0;
      if (!nav) return;
      const inset = Math.max(nav.offsetHeight + 0.5 * root, 4 * root);
      if (needsLayout) parent?.style.setProperty("--stay-tab-offset", measuredRem(inset, root));
      // A section is current once its opening is visible below the sticky bar.
      const edge = inset + (phone.matches ? 2.5 * root : 1);
      let current = items[0];
      let nearest = -Infinity;
      for (const item of items) {
        const { top } = item.section.getBoundingClientRect();
        if (top <= edge && top > nearest) {
          nearest = top;
          current = item;
        }
      }
      if (phone.matches && current.section.getBoundingClientRect().bottom <= edge) {
        previous?.removeAttribute("aria-current");
        delete nav.dataset.tracking;
        previous = undefined;
        needsLayout = false;
        return;
      }

      const link = current.link;
      if (!needsLayout && previous === link) return;
      const initial = !previous;
      previous?.removeAttribute("aria-current");
      link.setAttribute("aria-current", "location");
      nav.style.setProperty(
        "--tab-x",
        measuredRem(link.offsetLeft - 0.5 * root, root),
      );
      nav.style.setProperty(
        "--tab-center",
        measuredRem(link.offsetTop + link.offsetHeight / 2, root),
      );
      nav.style.setProperty(
        "--tab-width",
        measuredRem(link.offsetWidth + root, root),
      );
      nav.style.setProperty(
        "--tab-height",
        measuredRem(link.offsetHeight + 0.875 * root, root),
      );
      nav.dataset.tracking = initial ? "ready" : "moving";
      const left = link.offsetLeft - 0.75 * root;
      const right = link.offsetLeft + link.offsetWidth + 0.75 * root;
      if (left < nav.scrollLeft || right > nav.scrollLeft + nav.clientWidth) {
        nav.scrollTo({
          left: link.offsetLeft + (link.offsetWidth - nav.clientWidth) / 2,
          behavior: initial || reducedMotion.matches ? "instant" : "smooth",
        });
      }
      previous = link;
      needsLayout = false;
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    const observer = new ResizeObserver(() => {
      root = rootFontSize();
      needsLayout = true;
      schedule();
    });
    observer.observe(nav);
    for (const { link, section } of items) {
      observer.observe(link);
      observer.observe(section);
    }
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("pageshow", schedule);
    return () => {
      observer.disconnect();
      parent?.style.removeProperty("--stay-tab-offset");
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("pageshow", schedule);
    };
  }, [children]);

  return (
    <nav className="section-tabs" aria-label="On this page" ref={navRef}>
      {children}
    </nav>
  );
}
