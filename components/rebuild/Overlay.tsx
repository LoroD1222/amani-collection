"use client";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { CarouselArrow, Action, Icon } from "../Media";
import { Picture } from "./Picture";
import type { PhotoSlot } from "./model";
import { whatsApp } from "../content";

export function Overlay({
  id,
  title,
  close,
  children,
  onKeyDown,
}: {
  id: string;
  title: string;
  close: () => void;
  children: ReactNode;
  onKeyDown?: React.KeyboardEventHandler<HTMLDialogElement>;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    const opener =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    el.showModal();
    return () => {
      el.close();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      className="collection-dialog"
      data-audit-overlay={id}
      aria-label={title}
      ref={ref}
      onKeyDown={onKeyDown}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="collection-panel">
        <button
          className="panel-close"
          type="button"
          onClick={close}
          aria-label="Close"
        >
          <Icon name="close" size={18} />
        </button>
        {children}
      </div>
    </dialog>
  );
}
export function Gallery({
  photos,
  close,
  start = 0,
}: {
  photos: PhotoSlot[];
  close: () => void;
  start?: number;
}) {
  const [index, setIndex] = useState(start),
    touch = useRef<{ x: number; y: number } | null>(null);
  const go = (n: number) =>
    setIndex((i) => (i + n + photos.length) % photos.length);
  return (
    <Overlay
      id="photo-gallery"
      title="Photo gallery"
      close={close}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          go(e.key === "ArrowRight" ? 1 : -1);
        }
      }}
    >
      <div
        className="gallery-stage"
        onTouchStart={(e) => {
          const point = e.touches[0];
          touch.current = e.touches.length === 1 && e.target instanceof HTMLImageElement &&
            e.target.parentElement === e.currentTarget
            ? { x: point.clientX, y: point.clientY }
            : null;
        }}
        onTouchEnd={(e) => {
          const p = e.changedTouches[0],
            start = touch.current;
          touch.current = null;
          if (!start || e.touches.length) return;
          const dx = p.clientX - start.x;
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(p.clientY - start.y))
            go(dx > 0 ? -1 : 1);
        }}
        onTouchCancel={() => {
          touch.current = null;
        }}
      >
        <Picture
          key={index}
          photo={photos[index]}
          sizes="(max-width: 43.75rem) max(100vw, 100dvh), 100vw"
          priority
        />
        <h3 className="gallery-caption">{photos[index].image}</h3>
        <div className="gallery-control">
          <button onClick={() => go(-1)} aria-label="Previous photo">
            <CarouselArrow previous />
          </button>
          <span aria-live="polite">
            {index + 1} of {photos.length}
          </span>
          <button onClick={() => go(1)} aria-label="Next photo">
            <CarouselArrow />
          </button>
        </div>
        <div className="gallery-thumbs">
          {photos.map((p, i) => (
            <button
              key={i}
              aria-label={"Go to " + p.image}
              aria-pressed={index === i}
              onClick={() => setIndex(i)}
            >
              <Picture photo={p} sizes="5.625rem" />
            </button>
          ))}
        </div>
      </div>
    </Overlay>
  );
}
export function Confirmation({
  trip = false,
  summary,
  close,
}: {
  trip?: boolean;
  summary: string[];
  close: () => void;
}) {
  return (
    <Overlay
      id={trip ? "trip-sent" : "request-sent"}
      title="Request confirmation"
      close={close}
    >
      <div className="confirm-picture" />
      <div className="panel-copy">
        <h2>Asante!</h2>
        <p>Preview request complete. Nothing was sent or booked.</p>
        <ul>
          {summary.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
        <Action onClick={close}>Back to the page</Action>{" "}
        <Action tone="dark" href={whatsApp}>
          Message us on WhatsApp
        </Action>
      </div>
    </Overlay>
  );
}
