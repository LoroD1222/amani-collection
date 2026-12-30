import media from "./media.json";
import type { CSSProperties, ReactNode } from "react";
export type PhotoName = keyof typeof media;
export function Photo({
  name,
  alt = "",
  sizes = "100vw",
  className = "",
  eager = false,
  priority = false,
  style,
}: {
  name: PhotoName;
  alt?: string;
  sizes?: string;
  className?: string;
  eager?: boolean;
  priority?: boolean;
  style?: CSSProperties;
}) {
  const { width, height, widths } = media[name];
  const file = (w: number) => "/media/" + name + "-" + w + ".webp";
  return (
    <img
      className={"photo " + className}
      src={file(widths[widths.length - 1])}
      srcSet={widths.map((w) => file(w) + " " + w + "w").join(", ")}
      sizes={priority || eager || sizes.startsWith("auto") ? sizes : "auto, " + sizes}
      width={width}
      height={height}
      alt={alt}
      data-photo={name}
      style={style}
      decoding="async"
      loading={priority || eager ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
    />
  );
}
export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  return (
    <img
      alt=""
      className="media-icon"
      width={size}
      height={size}
      style={{ "--icon-size": size / 16 + "rem" } as CSSProperties}
      src={"/media/" + name + ".svg"}
    />
  );
}
export function CarouselArrow({ previous = false }: { previous?: boolean }) {
  return (
    <i aria-hidden="true" className="carousel-arrow" data-previous={previous} />
  );
}
export function Logo() {
  return (
    <img
      className="logo"
      width="182"
      height="65"
      alt="Amani Collection"
      src="/media/logo.png"
    />
  );
}
export function SafariLogo() {
  return (
    <img
      src="/media/safaris-logo.png"
      alt="Amani Safaris"
      width="136"
      height="34"
      loading="lazy"
    />
  );
}
export function Tripadvisor() {
  return (
    <img
      width="194"
      height="30"
      alt="Tripadvisor"
      src="/media/tripadvisor.png"
      loading="lazy"
    />
  );
}
export function Action({
  children,
  href,
  onClick,
  tone = "clay",
  chat = false,
  audit,
  target,
  current,
}: {
  children: ReactNode;
  href?: string;
  onClick?: (event: React.MouseEvent<HTMLElement>) => void;
  tone?: "clay" | "light" | "dark";
  chat?: boolean;
  audit?: string;
  target?: string;
  current?: "location" | "page";
}) {
  const props = { className: "cta " + tone + (chat ? " chat" : ""), onClick, "data-audit": audit };
  const arrow = { clay: "arrow", light: "arrow-dark", dark: "arrow-white" };
  const whatsapp = tone === "light" ? "chat" : "whatsapp-light";
  const iconName = chat ? whatsapp : arrow[tone];
  const content = (
    <>
      <span>{children}</span>
      <i>
        <Icon
          name={iconName}
          size={tone === "clay" && !chat ? 22 : 20}
        />
      </i>
    </>
  );
  return href ? (
    <a
      {...props}
      href={href}
      target={target}
      aria-current={current}
      rel={target ? "noopener noreferrer" : undefined}
    >
      {content}
    </a>
  ) : (
    <button type="button" {...props}>
      {content}
    </button>
  );
}
