import Image from "next/image";
import Link from "next/link";
import { Action, Icon, SafariLogo } from "@/components/Media";
import { whatsApp } from "@/components/content";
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
    <main className="safari-landing">
      <a className="skip" href="#itineraries">
        Skip to safaris
      </a>
      <section className="safari-cover" aria-labelledby="safari-title">
        <div className="safari-scene">
          <div className="safari-canvas">
            <picture>
              <source
                media="(max-width: 600px)"
                srcSet="/media/safari-track-800.webp"
              />
              <Image
                unoptimized
                priority
                src="/media/safari-track-1600.webp"
                alt="Two cheetahs beside a savannah track with a safari vehicle in the distance"
                width={1600}
                height={900}
                className="safari-track"
              />
            </picture>
            <h1 id="safari-title">See them wild</h1>
            <Image
              unoptimized
              src="/media/safari-track-cheetahs.webp"
              alt=""
              width={760}
              height={240}
              className="safari-cheetahs"
            />
          </div>
          <p className="safari-intro">
            Private safaris in northern Tanzania, with your own guide and 4×4.
          </p>
        </div>
        <header className="safari-header">
          <nav aria-label="Safari navigation">
            <a href="#itineraries">Safaris</a>
            <a href="#safari-month">When to go</a>
            <Link href="/#stays">Lodges</Link>
            <a href="/our-story">Our story</a>
          </nav>
          <a
            className="safari-brand"
            href="/safaris"
            aria-label="Amani Safaris home"
          >
            <SafariLogo />
            <span aria-hidden="true">SAFARIS</span>
          </a>
          <Action href={whatsApp}>Plan your safari</Action>
        </header>
        <form
          className="safari-finder"
          method="get"
          action="/safaris#itineraries"
          aria-label="Find a safari"
        >
          {fields.map(({ name, label, options, value }) => (
            <label key={name}>
              <span id={"label-" + name}>{label}</span>
              <select
                aria-labelledby={"label-" + name}
                id={"safari-" + name}
                name={name}
                defaultValue={value}
              >
                {options.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </label>
          ))}
          <button type="submit" className="cta clay">
            <span>Show the safaris</span>
            <i>
              <Icon name="arrow" size={22} />
            </i>
          </button>
        </form>
      </section>
      <SafariRoutes key={length} length={length} month={month} level={level} />
    </main>
  );
}
