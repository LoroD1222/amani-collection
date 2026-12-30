"use client";
import { useEffect, useEffectEvent, useRef, type ReactNode, type RefObject } from "react";

export function useCardRotation(
  group: RefObject<HTMLElement | null>,
  count: number,
  advance: () => void,
  selected?: number,
) {
  const next = useEffectEvent(advance);

  useEffect(() => {
    const cards = group.current;
    if (!cards || count < 2) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let timer: number | undefined;

    function restart() {
      window.clearInterval(timer);
      if (!visible || document.hidden || motion.matches) return;
      timer = window.setInterval(() => {
        // Hold the current card during keyboard navigation or link interaction.
        if (cards?.querySelector("a:hover, a:focus, :focus-visible") || document.querySelector("dialog[open]")) return;
        next();
      }, 8000);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      restart();
    });
    observer.observe(cards);
    cards.addEventListener("click", restart);
    document.addEventListener("visibilitychange", restart);
    motion.addEventListener("change", restart);
    return () => {
      window.clearInterval(timer);
      observer.disconnect();
      cards.removeEventListener("click", restart);
      document.removeEventListener("visibilitychange", restart);
      motion.removeEventListener("change", restart);
    };
  }, [count, group, selected]);
}

export function RotatingCards({
  className, label, count, advance, children,
}: {
  className: string;
  label: string;
  count: number;
  advance: () => void;
  children: ReactNode;
}) {
  const group = useRef<HTMLDivElement>(null);
  useCardRotation(group, count, advance);
  return (
    <div className={className} ref={group} role="group" aria-label={label}>
      {children}
    </div>
  );
}
