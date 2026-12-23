import { Detail, Cover, Picture, SceneCard } from "@/components/Detail";
import { Icon } from "@/components/Media";
import { Suites, Rates, Dates, StayProvider } from "@/components/StayOptions";
import { RouteMap } from "@/components/RouteMap";
import { properties, stayUrl } from "@/components/content";
import { details } from "@/components/routes";
export const metadata = details("properties/eserian-ngorongoro");
export default function Eserian() {
  return (
    <StayProvider>
      <Detail
        id="properties/eserian-ngorongoro"
        intro={
          <Cover title="Eserian" photo="eserianHouse" mask>
            <div>
              <p className="subtitle">Makarot Hills, Ngorongoro</p>
              <p>Your room, your deck, and the plains below it.</p>
            </div>
            <div className="duo">
              <div>
                <p className="subtitle">From $288 a night</p>
                <small>Meals and game drives included</small>
              </div>
              <Dates />
            </div>
          </Cover>
        }
        booking={
          <aside className="reserve ink" data-audit-section="booking">
            <p className="subtitle">Eserian Ngorongoro</p>
            <p>From $288 a night, meals and game drives included</p>
            <Dates />
          </aside>
        }
      >
        {" "}
        <section className="spread included" data-audit-section="included">
          <h2 className="lead">
            High in the Makarot Hills, you look down on the Serengeti, Ndutu and
            Olduvai Gorge, all at once.
          </h2>
          <div>
            <h3 className="subtitle">All of this is in the price</h3>
            <div className="benefits">
              {[
                "Every meal, and a lunch box for the road",
                "Sundowners as the light goes",
                "Guided walks on Makarot Hill",
                "Drives to the crater, Ndutu and Olduvai",
                "Bush breakfasts and bush dinners",
                "Visits to a Maasai village",
              ].map((text, i) => (
                <p key={text}>
                  <Icon name={"sub-Icon" + (i + 2)} size={28} />
                  {text}
                </p>
              ))}
            </div>
          </div>
        </section>
        <section className="spread" id="rooms" data-audit-section="rooms">
          <h2>Pick your room</h2>
          <Suites />
        </section>
        <section className="ink crater" data-audit-section="crater">
          <h2>One hour</h2>
          <Picture
            name="elephantDetail"
            alt="Elephant in the Ngorongoro Crater"
          />
          <div className="fade" />
          <p className="lead">to the floor of the Ngorongoro Crater</p>
          <p>
            Lions, elephants, rhinos and flamingos all live down there. The
            drive is included in your stay.
          </p>
        </section>
        <section className="spread ink more-days" data-audit-section="days-out">
          <div className="trio">
            <SceneCard
              photo="gorgeWalk"
              title="Olduvai Gorge"
              text="Look out over the place where our story began. It’s a short drive away."
            />
            <SceneCard
              photo="ndutu"
              title="The Ndutu plains"
              text="Open grassland, an easy drive from the lodge."
            />
            <SceneCard
              photo="makarot"
              title="Makarot Hill on foot"
              text="Walk out with a guide, straight from the lodge."
            />
          </div>
          <p>
            Also within reach: Maasai villages, Nasera Rock, the Lemuta Hills,
            Laetoli and the Shifting Sand.
          </p>
        </section>
        <section className="spread" data-audit-section="evenings">
          <h2>When the sun goes down</h2>
          <div className="evenings">
            {(
              [
                [
                  "windowSun",
                  "Sundowners",
                  "Drinks at the window while the sky turns.",
                ],
                [
                  "dinnerBush",
                  "Dinner in the bush",
                  "A lantern, a table and more stars than you can count.",
                ],
                [
                  "bar",
                  "One more at the bar",
                  "Cold beers, good wine and a warm welcome.",
                ],
              ] as const
            ).map(([name, title, copy]) => (
              <article key={name}>
                <Picture name={name} alt={title} />
                <h3>{title}</h3>
                <p>{copy}</p>
              </article>
            ))}
          </div>
        </section>
        <section
          className="spread cream"
          id="prices"
          data-audit-section="prices"
        >
          <Rates />
          <div className="trio terms">
            <div>
              <h3>Stay longer</h3>
              <p>Four nights or more at any Amani stays, and we take 5% off.</p>
            </div>
            <div>
              <h3>Bring the children</h3>
              <p>
                Under-fives stay free. Ages 6 to 11 sharing with two adults pay
                half.
              </p>
            </div>
            <div>
              <h3>Before you book</h3>
              <p>
                Check in from 12 noon, out by 10 am. Christmas, New Year and
                Easter nights cost $20 more a person.
              </p>
            </div>
          </div>
        </section>
        <RouteMap />
        <section className="spread" data-audit-section="other-stays">
          <h2>Before and after Eserian</h2>
          <div className="next-stays">
            {[3, 0].map((i) => {
              const p = properties[i];
              return (
                <div key={p.id}>
                  <h3 className="subtitle">
                    {i ? "Start here, in Arusha" : "Then on to the Mara"}
                  </h3>
                  <a className="scene-card ink" href={stayUrl(i)}>
                    <Picture name={i ? "lodgeTile" : "lamaiTile"} alt={p.alt} />
                    <div className="split">
                      <small>Open now</small>
                      <Icon name="open" size={52} />
                    </div>
                    <small>{p.area}</small>
                    <p className="stay-heading">{p.name}</p>
                    <p>{p.intro}</p>
                    <small>{p.features}</small>
                    <b>
                      {p.price
                        ? "From $" + p.price + " a night"
                        : "Price on request"}
                    </b>
                  </a>
                </div>
              );
            })}
          </div>
        </section>
      </Detail>
    </StayProvider>
  );
}
