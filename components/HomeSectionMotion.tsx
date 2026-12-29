"use client";

import { useEffect } from "react";

export function HomeSectionMotion() {
  useEffect(() => {
    if (CSS.supports("animation-timeline: view()")) return;

    const sections = document.querySelectorAll<HTMLElement>(
      ".collection-home > section:not(.hero), .collection-home + footer .karibu",
    );
    const motion = matchMedia("(prefers-reduced-motion: no-preference)");
    const visible = new Set<HTMLElement>();
    let frame = 0;

    const paint = () => {
      frame = 0;
      const viewport = document.documentElement.clientHeight;
      const offsets = Array.from(visible, (section) => {
        const { top, height } = section.getBoundingClientRect();
        const travel = (viewport - top) / (viewport + height);
        const progress = Math.max(
          0,
          Math.min(1, (travel - 0.15) / 0.70),
        );
        return { section, progress };
      });
      for (const { section, progress } of offsets) {
        section.style.setProperty("--depth-progress", progress.toFixed(4));
      }
    };
    const schedule = () => {
      if (!frame && visible.size) frame = requestAnimationFrame(paint);
    };
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const section = entry.target as HTMLElement;
        if (entry.isIntersecting) visible.add(section);
        else visible.delete(section);
      }
      schedule();
    });

    const stop = () => {
      observer.disconnect();
      visible.clear();
      cancelAnimationFrame(frame);
      frame = 0;
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      sections.forEach((section) =>
        section.style.removeProperty("--depth-progress"),
      );
    };
    const sync = () => {
      stop();
      if (!motion.matches) return;
      sections.forEach((section) => observer.observe(section));
      window.addEventListener("scroll", schedule, { passive: true });
      window.addEventListener("resize", schedule);
    };
    sync();
    motion.addEventListener("change", sync);
    return () => {
      motion.removeEventListener("change", sync);
      stop();
    };
  }, []);
  return null;
}
