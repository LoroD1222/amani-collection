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
  return (
    <Detail id="our-story">
      <section className="stay-hero ink story-cover drift-scene" data-drift-exit data-audit-section="hero">
        <Picture
          className="drift-art"
          photo={hero.photos[0]}
          sizes="(max-width: 700px) 266vw, 100vw"
          priority
        />
        <PhotoSweep />
        <Menu detail />
        <h1 id="content">Peace</h1>
        <Picture
          className="story-house drift-art"
          photo={hero.photos[1]}
          sizes="(max-width: 700px) 266vw, 100vw"
          decorative
          priority
        />
      </section>
      <section className="story-meaning" data-audit-section="meaning">
        <h2 className="story-lead">{meaning.text[0]}</h2>
        <p>{meaning.text[1]}</p>
      </section>
      <section className="story-founders drift-scene" data-drift-exit="panel" data-audit-section="founders">
        <Picture
          className="drift-art"
          photo={founders.photos[0]}
          sizes="(max-width: 700px) 148vw, 100vw"
        />
        <PhotoSweep />
        <h2>{founders.text[0]}</h2>
      </section>
      <Years />
      <section className="story-values drift-scene" data-audit-section="values">
        <Picture className="drift-photo" photo={words.photos[0]} />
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
      <section className="story-evening drift-scene" data-audit-section="evening-drinks">
        <Picture className="drift-photo" photo={words.photos[0]} />
        <div>
          <p>{words.text[7]}</p>
          <Action href="/plan-your-trip">Plan your trip</Action>
        </div>
      </section>
    </Detail>
  );
}
