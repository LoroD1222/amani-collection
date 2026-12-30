"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

export function SectionMotion() {
  const pathname = usePathname();
  useEffect(() => {
    if (
      CSS.supports("animation-timeline: view()") &&
      CSS.supports("animation-range: cover 23% cover 77%") &&
      CSS.supports("animation-range: exit-crossing 0% exit-crossing 100%")
    ) {
      return;
    }

    const sections = document.querySelectorAll<HTMLElement>(
      ".collection-home > section, .collection-home + footer .karibu, .drift-scene",
    );
    // Live collections follow filtered lodge cards and replacement room photos.
    const tracks = new Map(
      Array.from(
        sections,
        (section) =>
          [
            section,
            section.getElementsByClassName(
              "depth-track",
            ) as HTMLCollectionOf<HTMLElement>,
          ] as const,
      ),
    );
    const motion = matchMedia("(prefers-reduced-motion: no-preference)");
    const rangeStart = pathname === "/" ? 0.27 : 0.23;
    const rangeLength = 1 - 2 * rangeStart;
    const visible = new Set<HTMLElement>();
    let frame = 0;

    const paint = () => {
      frame = 0;
      const viewport = document.documentElement.clientHeight;
      const targets = Array.from(visible).flatMap((section) => [
        section,
        ...(tracks.get(section) ?? []),
      ]);
      const offsets = targets.map((target) => {
        const { top, height } = target.getBoundingClientRect();
        const travel = (viewport - top) / (viewport + height);
        const progress = Math.max(
          0,
          Math.min(
            1,
            target.classList.contains("hero") || target.hasAttribute("data-drift-hero")
              ? -top / Math.max(1, height)
              : (travel - rangeStart) / rangeLength,
          ),
        );
        const property = target.classList.contains("hero") ? "--home-exit" : "--depth-progress";
        return { target, property, progress: progress.toFixed(4) };
      });
      for (const { target, property, progress } of offsets) {
        if (target.style.getPropertyValue(property) !== progress) {
          target.style.setProperty(property, progress);
        }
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

    const changes = new MutationObserver(schedule);
    const stop = () => {
      changes.disconnect();
      observer.disconnect();
      visible.clear();
      cancelAnimationFrame(frame);
      frame = 0;
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      tracks.forEach((children, section) => {
        section.style.removeProperty("--depth-progress");
        section.style.removeProperty("--home-exit");
        for (const child of children) {
          child.style.removeProperty("--depth-progress");
        }
      });
    };
    const sync = () => {
      stop();
      if (!motion.matches) return;
      sections.forEach((section) => {
        observer.observe(section);
        changes.observe(section, { childList: true, subtree: true });
      });
      window.addEventListener("scroll", schedule, { passive: true });
      window.addEventListener("resize", schedule);
    };
    sync();
    motion.addEventListener("change", sync);
    return () => {
      motion.removeEventListener("change", sync);
      stop();
    };
  }, [pathname]);
  return null;
}
