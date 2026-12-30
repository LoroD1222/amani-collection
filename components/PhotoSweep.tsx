"use client";

import { useEffect, useRef } from "react";

const frames = new Map<Element, HTMLElement>();
let observer: IntersectionObserver | undefined;

export function PhotoSweep() {
  const veil = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const layer = veil.current;
    const frame = layer?.parentElement;
    if (!layer || !frame || !("IntersectionObserver" in window)) return;

    const motion = matchMedia("(prefers-reduced-motion: no-preference)");
    function detach() {
      observer?.unobserve(frame!);
      frames.delete(frame!);
      delete layer!.dataset.reveal;
      if (!frames.size) {
        observer?.disconnect();
        observer = undefined;
      }
    }
    function sync() {
      if (!motion.matches) return detach();
      observer ??= new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const veil = frames.get(entry.target);
            if (!veil) continue;
            if (!entry.isIntersecting) veil.dataset.reveal = "pending";
            else if (
              entry.intersectionRatio >= 0.4 ||
              (entry.rootBounds &&
                entry.intersectionRect.height >=
                  entry.rootBounds.height * 0.65 &&
                entry.intersectionRect.width >=
                  entry.boundingClientRect.width * 0.4)
            ) {
              veil.dataset.reveal = "entered";
            }
          }
        },
        { threshold: [0, 0.1, 0.2, 0.3, 0.4] },
      );
      frames.set(frame!, layer!);
      observer.observe(frame!);
    }
    sync();
    motion.addEventListener("change", sync);
    return () => {
      motion.removeEventListener("change", sync);
      detach();
    };
  }, []);
  return <span aria-hidden="true" className="photo-sweep" ref={veil} />;
}
