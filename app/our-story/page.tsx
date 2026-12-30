import { PhotoSweep } from "@/components/PhotoSweep";
import "./story.css";
import { Detail } from "@/components/Detail";
import { Action } from "@/components/Media";
import { Menu } from "@/components/Hero";
import { details } from "@/components/routes";
import { Years } from "@/components/rebuild/Years";
import story from "@/components/rebuild/story.json";
import { Picture } from "@/components/rebuild/Picture";
export const metadata = details("our-story");
export default function Story() {
  const [hero, meaning, founders, , words] = story;
  const [lead, ...introduction] = meaning.text[0].split(". ");
  return (
    <Detail id="our-story">
      <section className="stay-hero ink story-cover drift-scene" data-drift-hero data-audit-section="hero">
        <Picture
          photo={hero.photos[0]}
          sizes="(max-width: 700px) 266vw, 100vw"
          priority
        />
        <PhotoSweep />
        <Menu detail />
        <h1 id="content" className="drift-title">Peace</h1>
        <Picture
          className="story-house"
          photo={hero.photos[1]}
          sizes="(max-width: 700px) 266vw, 100vw"
          decorative
          priority
        />
      </section>
      <section className="story-meaning" data-audit-section="meaning">
        <h2 className="story-lead">{lead}. <span className="story-wide">{introduction.join(". ")}</span></h2>
        <h2 className="story-phone">{founders.text[0]}</h2>
        <p className="story-phone">{introduction.join(". ")}</p>
        <p>{meaning.text[1]}</p>
      </section>
      <section className="story-founders drift-scene" data-audit-section="founders">
        <Picture
          className="drift-photo"
          photo={founders.photos[0]}
          sizes="(max-width: 700px) 148vw, 100vw"
        />
        <PhotoSweep />
        <h2 className="drift-title">{founders.text[0]}</h2>
      </section>
      <Years />
      <section className="story-values" data-audit-section="values">
        <Picture photo={words.photos[0]} />
        <div className="story-words">
          {[0, 2, 4].map((i) => (
            <div key={i}>
              <h2>{words.text[i]}</h2>
              <p>{words.text[i + 1]}</p>
            </div>
          ))}
        </div>
        <div className="story-desktop-cta">
          <p>{words.text[7]}</p>
          <Action href="/plan-your-trip">Plan your trip</Action>
        </div>
      </section>
      <section className="story-evening" data-audit-section="evening-drinks">
        <Picture photo={words.photos[0]} />
        <div>
          <p>{words.text[7]}</p>
          <Action href="/plan-your-trip">Plan your trip</Action>
        </div>
      </section>
    </Detail>
  );
}
