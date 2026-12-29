import { canonical, indexable } from "@/app/site";
import type { Metadata } from "next";
export const pages = {
  "properties/eserian-ngorongoro": [
    "Eserian Ngorongoro Lodge",
    "Explore Eserian’s rooms, full-board rates and included game drives near Ngorongoro Crater in the Makarot Hills.",
    "eserianHouse",
  ],
  safaris: [
    "Amani Safaris",
    "Explore nine private Tanzania safaris from three to fifteen days. Choose your dates and follow every stop on the itinerary map.",
    "safari-track",
  ],
  activities: [
    "Tanzania Safari Activities",
    "Discover Serengeti balloon safaris, Ngorongoro Crater game drives and coffee estate walks in Arusha.",
    "balloonSky",
  ],
  restaurants: [
    "Restaurants in Arusha and Olduvai",
    "Explore Olduvai Museum Restaurant, Amani Farmhouse and Safari Lodge dining. Find a table on your Tanzania safari route.",
    "tableNight",
  ],
  "your-route": [
    "Your Tanzania Safari Route",
    "Review your selected Tanzania safari itinerary and send your travel preferences to the Amani team.",
    "routeEserian",
  ],
  "thank-you": [
    "Thank you",
    "Return to the Amani Collection after your enquiry.",
    "thanks",
  ],
  "our-story": [
    "Our Story",
    "Meet the Mrosso family and discover how Amani grew from one lodge in Arusha to a collection of stays in Tanzania.",
    "storyLawn",
  ],
  contact: [
    "Contact and Safari Questions",
    "Contact Amani Collection in Arusha and find answers about stays, transfers, children and seasonal rates.",
    "storyLodge",
  ],
  "privacy-policy": [
    "Privacy Policy",
    "Read about personal information collected by Amani Collection for bookings and safari enquiries.",
    "storyLawn",
  ],
  "not-found": [
    "Page not found",
    "Find your way back to Amani Collection or ask our team for help.",
    "gnu-cut",
  ],
} as const;
export type PageName = keyof typeof pages;
export function searchable(id: string) {
  return !["thank-you", "not-found", "your-route", "privacy-policy"].includes(
    id,
  );
}
export function socialMetadata(
  title: string,
  description: string,
  path: string,
  photo: string,
  alt?: string,
): Pick<Metadata, "openGraph" | "twitter"> {
  const origin =
    "https://" +
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ||
      "amani-collection.vercel.app");
  const url = new URL(path, origin).href;
  const images = [
    {
      url: new URL("/share/" + photo + ".jpg", origin).href,
      type: "image/jpeg",
      width: 1200,
      height: 630,
      alt,
    },
  ];
  return {
    openGraph: {
      title,
      description,
      url,
      images,
      type: "website",
      siteName: "Amani Collection",
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export function details(id: PageName): Metadata {
  const [name, description, photo] = pages[id],
    title = name + " | Amani Collection",
    url = canonical + id;
  const allow = indexable && searchable(id);
  return {
    title,
    description,
    alternates: { canonical: id === "not-found" ? null : url },
    robots: { index: allow, follow: allow },
    ...socialMetadata(
      title,
      description,
      "/" + id,
      id === "not-found" ? "collection" : photo,
    ),
  };
}
