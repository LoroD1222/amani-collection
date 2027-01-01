"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

export function SectionMotion() {
  const pathname = usePathname();
  useEffect(() => {
    if (
      CSS.supports("animation-timeline: view()") &&
      CSS.supports("animation-range: cover 23% cover 77%") &&
      CSS.supports("animation-range: entry 0% entry 100%, exit-crossing 0% exit-crossing 100%")
    ) {
      return;
    }

    const sections = document.querySelectorAll<HTMLElement>(
      ".collection-home > section, .drift-scene",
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
    const visible = new Set<HTMLElement>();
    let frame = 0;
    const clamp = (value: number) => Math.max(0, Math.min(1, value));

    const paint = () => {
      frame = 0;
      const viewport = document.documentElement.clientHeight;
      const targets = Array.from(visible).flatMap((section) => [
        section,
        ...(tracks.get(section) ?? []),
      ]);
      const offsets = targets.map((target) => {
        const homeHero = target.classList.contains("hero");
        const stage = homeHero ? target.querySelector(".stage") ?? target : target;
        const { top, height } = stage.getBoundingClientRect();
        const exit = target.dataset.driftExit;
        let progress: number;
        if (exit === "panel" && top > 0) {
          // Approach ends when the section is fully visible or reaches the top edge.
          progress = clamp((viewport - top) / Math.max(1, Math.min(viewport, height))) - 1;
        } else if (homeHero || exit !== undefined) {
          progress = clamp(-top / Math.max(1, height));
        } else {
          const diningFeature = target.classList.contains("feature");
          const rangeStart = diningFeature ? 0.17 : target.closest(".drift-scene") ? 0.23 : 0.27;
          const rangeEnd = diningFeature ? 0.64 : 1 - rangeStart;
          const travel = (viewport - top) / (viewport + height);
          progress = clamp((travel - rangeStart) / (rangeEnd - rangeStart));
        }
        const property = homeHero ? "--home-exit" : "--depth-progress";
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
