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
      <section className="stay-hero ink story-cover" data-audit-section="hero">
        <Picture photo={hero.photos[0]} priority />
        <Menu detail />
        <h1 id="content">Peace</h1>
      </section>
      <section className="stay-pad" data-audit-section="meaning">
        <h2 className="story-lead">{meaning.text[0]}</h2>
        <p>{meaning.text[1]}</p>
      </section>
      <section className="big-scene" data-audit-section="founders">
        <Picture photo={founders.photos[0]} />
        <div>
          <h2>{founders.text[0]}</h2>
        </div>
      </section>
      <Years />
      <section className="stay-pad faq-split" data-audit-section="values">
        <Picture photo={words.photos[0]} />
        <div>
          {[0, 2, 4].map((i) => (
            <div key={i}>
              <h2>{words.text[i]}</h2>
              <p>{words.text[i + 1]}</p>
            </div>
          ))}
          <Action href="/plan-your-trip">Plan your trip</Action>
        </div>
      </section>
    </Detail>
  );
}
