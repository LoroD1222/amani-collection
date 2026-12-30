import { Detail, Cover, Picture } from "@/components/Detail";
import { RequestForm } from "@/components/RequestForm";
import { RouteMap } from "@/components/RouteMap";
import { Action, Icon } from "@/components/Media";
import { properties, regions } from "@/components/content";
import { details } from "@/components/routes";
import { readTrip, type Query } from "@/components/trip";
export const metadata = details("your-route");
export default async function Itinerary({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  const trip = readTrip(await searchParams) ?? {
    nights: 7,
    regions: ["Ngorongoro", "Serengeti"],
    month: "July",
    adults: 2,
    children: 0,
    property: "",
    safari: "",
  };
  const { nights, regions: places, month, adults, children } = trip;
  const sample =
    nights === 7 &&
    places.join() === "Ngorongoro,Serengeti" &&
    !trip.safari &&
    (!trip.property ||
      [properties[0].name, properties[1].name].some(
        (p) => p === trip.property,
      ));
  const query = new URLSearchParams({
    ...trip,
    regions: places.join(),
    nights: String(nights),
    adults: String(adults),
    children: String(children),
  });
  const stays = places.map((name, i) => {
    const region = regions.indexOf(name),
      chosen =
        properties.find(
          (p) => p.region === region && p.name === trip.property,
        ) ?? properties[[3, 1, 0][region]];
    const count =
      Math.floor(nights / places.length) +
      Number(i >= places.length - (nights % places.length));
    return {
      chosen,
      count,
      label:
        count + (count === 1 ? " night" : " nights") + " at " + chosen.name,
    };
  });
  const stops = sample
    ? [
        ["Land at Kilimanjaro", "We’ll meet you at the airport"],
        [
          "Three nights at Eserian",
          "Ngorongoro, an hour from the crater floor",
        ],
        ["Four nights at Lamai", "Under a kilometre from the Mara River"],
        ["Fly out from Kogatende", "The airstrip is under 5 km from camp"],
      ]
    : stays.map(({ label, chosen }) => [label, chosen.area]);
  return (
    <Detail id="your-route">
      <Cover
        title={
          nights === 7
            ? "Seven nights"
            : nights + (nights === 1 ? " night" : " nights")
        }
        cutout="flamingos-cut"
      >
        <p className="lead">
          {sample ? "Ngorongoro first, then the Serengeti" : places.join(" · ")}
        </p>
        <div>
          <p>
            {month === "July" && adults === 2 && !children
              ? "In July, for two adults. It’s a first idea, and all of it can change."
              : "In " +
                month +
                ", for " +
                adults +
                (adults === 1 ? " adult" : " adults") +
                (children
                  ? ", " + children + (children === 1 ? " child" : " children")
                  : "") +
                ". It’s a first idea, and all of it can change."}
          </p>
          <Action tone="light" href={"/?" + query + "#plan-your-trip"}>
            Change it
          </Action>
        </div>
      </Cover>
      <RouteMap stop={properties.findIndex((p) => p === stays.at(-1)?.chosen)}>
        <ol>
          {stops.map(([title, text], i) => (
            <li key={title}>
              <Icon
                name={i === stops.length - 1 ? "sub-Marker1" : "sub-Marker"}
                size={16}
              />
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </RouteMap>
      <section className="spread days" data-audit-section="itinerary">
        <h2>How the days could go</h2>
        {sample ? (
          <>
            <article>
              <Picture
                name="routeEserian"
                alt="An Eserian room overlooking the plains"
                parallax
              />
              <div>
                <div>
                  <b>Nights one to three</b>
                  <h3>Eserian Ngorongoro</h3>
                </div>
                <div>
                  <h4>Settle in</h4>
                  <p>
                    Drive up from Kilimanjaro and watch the sun go down from the
                    lodge.
                  </p>
                </div>
                <div>
                  <h4>Down into the crater</h4>
                  <p>
                    A full day on the crater floor with lions, elephants and,
                    with luck, a rhino.
                  </p>
                </div>
                <div>
                  <h4>Olduvai, then dinner outside</h4>
                  <p>
                    The gorge and its museum by day, a lantern-lit table by
                    night.
                  </p>
                </div>
              </div>
            </article>
            <article>
              <Picture name="routeLamai" alt="A canvas suite at Lamai Camp" parallax />
              <div>
                <div>
                  <b>Nights four to seven</b>
                  <h3>Lamai Luxury Camp</h3>
                </div>
                <div>
                  <h4>Across the Serengeti</h4>
                  <p>
                    Go by road with a hot lunch at our Olduvai restaurant, or
                    fly and be there sooner.
                  </p>
                </div>
                <div>
                  <h4>
                    {month === "July"
                      ? "Two days at the river"
                      : "At the river"}
                  </h4>
                  <p>
                    {month === "July"
                      ? "July is when the herds usually start to cross. Your guide will know where to wait."
                      : "Four nights at Lamai"}
                  </p>
                </div>
                <div>
                  <h4>Slow last day</h4>
                  <p>
                    A morning walk, an outdoor shower, and a fire in your suite.
                  </p>
                </div>
              </div>
            </article>
          </>
        ) : (
          stays.map(({ label, chosen }) => (
            <article key={label}>
              <Picture name={chosen.photo} alt={chosen.alt} parallax />
              <div>
                <h3>{label}</h3>
                <p>{chosen.intro}</p>
                <p>{chosen.features}</p>
                <p>{chosen.access}</p>
              </div>
            </article>
          ))
        )}
      </section>
      <section className="spread cream write" data-audit-section="send">
        <div>
          <h2>Like it? Send it to our team</h2>
          <div>
            <h3>We check the dates</h3>
            <p>A real person in Arusha looks at your route and the rooms.</p>
          </div>
          <div>
            <h3>You get a price</h3>
            <p>
              {nights === 7
                ? "For all seven nights. Four nights or more with us means 5% off."
                : "Four nights or more with us means 5% off."}
            </p>
          </div>
          <div>
            <h3>You decide</h3>
            <p>Change it, sleep on it, or say yes.</p>
          </div>
        </div>
        <RequestForm trip={trip} />
      </section>
    </Detail>
  );
}
