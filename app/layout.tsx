import { ViewTransition } from "react";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { canonical, indexable } from "./site";
import { socialMetadata } from "@/components/routes";
import "./globals.css";
import "./phone.css";
import "./detail.css";
import "./collection.css";
import "./stay-art.css";
import "./collection-frames.css";
import "./navigation.css";
import "./home.css";
import "./parallax.css";
import "./lamai.css";
import "./responsive.css";
import "./farmhouse.css";
import "./hover.css";
const sans = localFont({
  src: "./fonts/instrument-sans.woff2",
  weight: "400 700",
  variable: "--sans",
  display: "swap",
});
const serif = localFont({
  src: "./fonts/young-serif.woff2",
  weight: "400",
  variable: "--serif",
  display: "swap",
});
const title = "Amani Collection | Tanzania Safari Lodges & Luxury Camps";
const description =
  "Explore six Amani stays in Arusha, Ngorongoro and the Serengeti. Compare lodges and tented camps, discover safari activities and plan your Tanzania trip.";
export const viewport: Viewport = { viewportFit: "cover", interactiveWidget: "resizes-content" };
export const metadata: Metadata = {
  metadataBase: new URL(canonical),
  title,
  description,
  alternates: { canonical },
  robots: { index: indexable, follow: indexable },
  ...socialMetadata(
    title,
    description,
    "/",
    "collection",
    "Tented suites at dusk in the northern Serengeti",
  ),
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={sans.variable + " " + serif.variable}>
      <body>
        <ViewTransition
          name="amani-page"
          default="none"
          update={{ "menu-switch": "menu-page-crossfade", default: "none" }}
        >
          <div>{children}</div>
        </ViewTransition>
      </body>
    </html>
  );
}
