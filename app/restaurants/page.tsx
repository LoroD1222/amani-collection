import { Detail, Cover, Picture } from "@/components/Detail";
import { Action } from "@/components/Media";
import { whatsApp } from "@/components/content";
import { details } from "@/components/routes";
export const metadata = details("restaurants");
function Table() {
  return <Action href={whatsApp}>Book a table</Action>;
}
function Introduction({
  place,
  name,
  text,
  hours,
}: {
  place: string;
  name: string;
  text: string;
  hours: string;
}) {
  return (
    <div className="restaurant-text">
      <div>
        <b data-audit-text>{place}</b>
        <h2>{name}</h2>
      </div>
      <div>
        <p>{text}</p>
        <p>{hours}</p>
        <Table />
      </div>
    </div>
  );
}
export default function Dining() {
  return (
    <Detail id="restaurants">
      <Cover title="Eat with us" photo="tableNight">
        <p className="lead">
          Three restaurants, and you don’t have to be staying to book a table.
        </p>
        <Table />
      </Cover>
      <section className="spread" data-audit-section="olduvai" id="olduvai">
        <div className="plate-pair">
          <Picture
            name="plate"
            alt="A Tanzanian lunch at Olduvai Museum Restaurant"
          />
          <Picture name="lookout" alt="Terrace overlooking Olduvai Gorge" />
        </div>
        <Introduction
          place="Ngorongoro, on the road to the Serengeti"
          name="Olduvai Museum Restaurant"
          text="A hot meal halfway between the crater and the Serengeti. Tanzanian dishes, grilled meat, fresh salads and lunch boxes to take with you, right beside the gorge and its museum."
          hours="Open every day."
        />
      </section>
      <section
        className="spread cream"
        data-audit-section="farmhouse"
        id="farmhouse"
      >
        <div className="trio">
          {(
            [
              ["tea", "High tea"],
              ["buffetLunch", "Buffet lunch"],
              ["picnic", "Picnic on the lawn"],
            ] as const
          ).map(([name, label]) => (
            <figure key={name}>
              <Picture name={name} alt={label + " at the Farmhouse"} />
              <figcaption>{label}</figcaption>
            </figure>
          ))}
        </div>
        <Introduction
          place="Dolly Estate, Arusha"
          name="Farmhouse Restaurant"
          text="Wide lawns, quiet tables and room for children to run around. Come for a long family lunch, or have us lay a picnic in the garden."
          hours="Hot lunch is $20 a person, dinner is $25."
        />
      </section>
      <section
        className="spread feature-pair"
        data-audit-section="safari-lodge"
        id="safari-lodge"
      >
        <Picture name="lodgeTable" alt="Dining table at Safari Lodge" />
        <Introduction
          place="Mringa Coffee Estate, Arusha"
          name="Safari Lodge Restaurant"
          text="Just off the main road out of Arusha, so it’s an easy last stop before the parks, or the first good meal after them. It’s quiet, and the coffee grows outside."
          hours="Hot lunch is $20 a person, dinner is $25."
        />
      </section>
    </Detail>
  );
}
