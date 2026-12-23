import Hero, { QuickActions } from "@/components/Hero";
import {
  Stays,
  Activities,
  Safaris,
  Rooms,
  Questions,
} from "@/components/Explore";
import Locations from "@/components/Locations";
import Reviews from "@/components/Reviews";
import Planner from "@/components/Planner";
import { PlanLink, TripSelection } from "@/components/Selection";
import { Action, Icon, Logo, Photo } from "@/components/Media";
import {
  navigation,
  properties,
  stayUrl,
  contact,
  whatsApp,
} from "@/components/content";
import { canonical } from "./site";

function Story() {
  return (
    <section
      id="our-story"
      data-audit-section="our-story"
      className="story ink"
    >
      <div className="story-image">
        <Photo
          name="lioness"
          sizes="135vw"
          alt="A lioness resting in long grass"
        />
      </div>
      <Logo />
      <div>
        <h2 data-audit="story-title">Amani means peace</h2>
        <div className="row">
          <p>
            It’s the Swahili word Edward and Lilian Mrosso chose for the dream
            they took up after early retirement, with brothers Charles and
            Samwel beside them.
          </p>
          <Action href={canonical + "our-story/"}>Read our story</Action>
        </div>
      </div>
    </section>
  );
}
function Dining() {
  return (
    <section className="dining" id="dining" data-audit-section="dining">
      <div className="feature ink">
        <Photo
          name="salad"
          alt="Sliced avocado salad at Olduvai Museum Restaurant"
        />
        <h2>Come hungry</h2>
        <div className="salad">
          <Photo name="salad" />
        </div>
        <div className="row">
          <div>
            <h3 className="subtitle">
              A hot lunch at Olduvai Museum Restaurant
            </h3>
            <p>Open every day, on the road from Ngorongoro to the Serengeti</p>
          </div>
          <PlanLink light label="Plan your stay" />
        </div>
      </div>
      <div className="restaurants">
        {(["buffet", "table"] as const).map((photo, i) => (
          <a key={photo} href="#stays">
            <div>
              <Photo
                name={photo}
                sizes="(max-width:700px) 100vw, 30vw"
                alt={
                  i
                    ? "Dining table set for lunch"
                    : "Garden buffet at the Farmhouse"
                }
              />
              <Icon name="open" size={52} />
            </div>
            <div>
              <b>Arusha</b>
              <h3>
                {i ? "Safari Lodge" : "Farmhouse"} <br />
                Restaurant
              </h3>
              <p>
                {i
                  ? "A quiet lunch among the coffee trees before the parks."
                  : "High tea, buffets and picnics in the garden."}
              </p>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}
function Footer() {
  return (
    <footer data-audit-section="footer" className="ink" id="footer">
      <div className="karibu">
        <h2>Karibu</h2>
        <Photo name="giraffes" sizes="(max-width:700px) 711px,100vw" />
      </div>
      <div className="columns">
        <div>
          <a href="#home">
            <Logo />
          </a>
          <p>Karibu means welcome. Come and see for yourself.</p>
          <Action href={whatsApp} chat tone="light">
            Chat on WhatsApp
          </Action>
        </div>
        <nav aria-label="Stays">
          <h3>Stays</h3>
          {[3, 2, 1, 0, 4, 5].map((i) => (
            <a key={i} href={stayUrl(i)}>
              {properties[i].name}
            </a>
          ))}
        </nav>
        <nav aria-label="Explore">
          <h3>Explore</h3>
          <a href="#ready-made-safaris">Safaris</a>
          {navigation.slice(1).map(([name, id]) => (
            <a key={id} href={"#" + id}>
              {name}
            </a>
          ))}
          <a href="#questions">Questions</a>
        </nav>
        <div>
          <h3>Talk to us</h3>
          <a href="tel:+255742136679">+255 742 136 679</a>
          <a href={"mailto:" + contact}>{contact}</a>
          <a href="#locations">Old Dodoma Road, Mringa, Arusha</a>
        </div>
      </div>
      <div className="legal row">
        <small>© 2026 Amani Collection</small>
        <a href={canonical + "privacy-policy/"}>Privacy policy</a>
      </div>
    </footer>
  );
}
const schema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Amani Collection",
  url: canonical,
  inLanguage: "en",
  publisher: {
    "@type": "Organization",
    name: "Amani Collection",
    url: canonical,
    logo: canonical + "media/logo.png",
    telephone: "+255742136679",
    email: contact,
  },
  mainEntity: {
    "@type": "ItemList",
    name: "Amani stays in Tanzania",
    itemListElement: properties.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: p.name,
      url: stayUrl(i),
    })),
  },
};
export default function Home() {
  return (
    <TripSelection>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
        }}
      />
      <a className="skip" href="#stays">
        Skip to stays
      </a>
      <main>
        <Hero />
        <Stays />
        <Activities />
        <Story />
        <Locations />
        <Safaris />
        <Dining />
        <Rooms />
        <Reviews />
        <Questions />
        <Planner />
      </main>
      <Footer />
      <QuickActions />
    </TripSelection>
  );
}
