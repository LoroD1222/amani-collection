import { Detail, Cover, Picture } from "@/components/Detail";
import { Action, Photo } from "@/components/Media";
import { details } from "@/components/routes";
export const metadata = details("our-story");
export default function Story() {
  return (
    <Detail id="our-story">
      <Cover title="Peace" photo="storyLawn" mask>
        <p className="lead">
          That’s what Amani means in Swahili, and it’s where all of this began.
        </p>
      </Cover>
      <section className="spread feature-pair" data-audit-section="family">
        <Photo
          name="courtyard"
          alt="Garden courtyard at Amani Safari Lodge"
          sizes="(max-width: 900px) 100vw, 70vw"
          style={{ objectPosition: "42% center", filter: "saturate(0.88)" }}
        />
        <div>
          <h2>Edward and Lilian retired early, and got to work</h2>
          <p>
            Edward and Lilian Mrosso had a dream, and after an early retirement
            they went for it: a place in Tanzania as peaceful as its name.
            Edward’s brothers Charles and Samwel joined in, and Amani became a
            family thing.
          </p>
          <p>
            It started with one lodge on a coffee estate in Arusha. Today it
            runs from there to the crater, and all the way up to the Mara.
          </p>
        </div>
      </section>
      <section className="spread cream" data-audit-section="timeline">
        <h2>One place at a time</h2>
        <div className="years">
          {(
            [
              ["2022", "storyLodge", "Amani Safari Lodge"],
              ["2024", "storyFarm", "Amani Farmhouse"],
              ["2025", "storyEserian", "Eserian Ngorongoro"],
              ["2026", "storyRestaurant", "Olduvai restaurant and Lamai Camp"],
              ["Next", "storyLobo", "Lobo Lodge and Lobo Camp"],
            ] as const
          ).map(([year, name, label]) => (
            <article key={year}>
              <h3>{year}</h3>
              <Picture name={name} alt={label} />
              <p>{label}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="spread ink" data-audit-section="values">
        <h2>What we hold on to</h2>
        <div className="feature-pair">
          <Picture name="team" alt="An Amani team member with a guest" />
          <div className="editorial-list">
            <div>
              <h3>The land comes first</h3>
              <p>
                We build around what’s already there, so the view stays the main
                thing.
              </p>
            </div>
            <div>
              <h3>Guides who know it by heart</h3>
              <p>
                They’re local, they’ve done this for years, and they still get
                excited about a leopard.
              </p>
            </div>
            <div>
              <h3>A trip that fits you</h3>
              <p>Your pace and your interests, not a fixed list of stops.</p>
            </div>
            <div>
              <h3>You feel at home</h3>
              <p>Good beds, good food, and people who remember your name.</p>
            </div>
          </div>
        </div>
      </section>
      <section className="detail-end split" data-audit-section="stay">
        <h2>Come and see it for yourself</h2>
        <Action href="/#stays">See the stays</Action>
      </section>
    </Detail>
  );
}
