import Image from "next/image";
import { Footer } from "@/components/Footer";
import { Menu, QuickActions } from "@/components/Hero";
import { SafariFinder } from "./SafariFinder";
import { details } from "@/components/routes";
import { SafariRoutes } from "./SafariRoutes";
import "../activities/activities.css";
import "./safaris.css";

export const metadata = details("safaris");

const lengths = ["Any length", "3 to 5 days", "7 to 10 days", "12 to 15 days"];
const months = [
  "Any time",
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const levels = ["Comfortable", "Luxury", "Not sure yet"];

function choice(value: string | string[] | undefined, options: string[]) {
  return typeof value === "string" && options.includes(value)
    ? value
    : options[0];
}

export default async function Page({ searchParams }: PageProps<"/safaris">) {
  const params = await searchParams;
  const length = choice(params.length, lengths);
  const month = choice(params.month, months);
  const level = choice(params.level, levels);
  const fields = [
    { name: "length", label: "How long", options: lengths, value: length },
    { name: "month", label: "When", options: months, value: month },
    { name: "level", label: "Level", options: levels, value: level },
  ];
  return (
    <>
      <main className="safari-landing">
        <a className="skip" href="#itineraries">
          Skip to safaris
        </a>
        <section className="safari-cover" aria-labelledby="safari-title">
          <Menu detail />
          <div className="safari-scene drift-scene" data-drift-exit>
            <div className="safari-canvas">
              <picture>
                <source
                  type="image/webp"
                  srcSet="/media/safari-track-800.webp 800w, /media/safari-track-1600.webp 1600w"
                  sizes="(max-width: 600px) 48rem, 112vw"
                />
                <img
                  fetchPriority="high"
                  decoding="async"
                  src="/media/safari-track-1600.webp"
                  alt="Two cheetahs beside a savannah track with a safari vehicle in the distance"
                  width={1600}
                  height={900}
                  className="safari-track drift-art"
                />
              </picture>
              <h1 id="safari-title">See them wild</h1>
              <Image
                unoptimized
                src="/media/safari-track-cheetahs.webp"
                alt=""
                width={760}
                height={240}
                className="safari-cheetahs drift-art"
              />
            </div>
            <p className="safari-intro">
              Private safaris in northern Tanzania, with your own guide and 4×4.
            </p>
          </div>
          <SafariFinder fields={fields} />
        </section>
        <SafariRoutes key={JSON.stringify([length, params.itinerary])} length={length} month={month} level={level}
          itinerary={typeof params.itinerary === "string" ? params.itinerary : undefined} />
      </main>
      <Footer detail />
      <QuickActions />
    </>
  );
}
