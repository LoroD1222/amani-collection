import { Picture as CollectionPhoto } from "@/components/rebuild/Picture";
import { Footer } from "@/components/Footer";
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
import { properties, stayUrl, contact } from "@/components/content";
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
          className="depth-photo"
          sizes="(max-width: 43.75rem) 60.625rem, (max-width: 90rem) 134vw, 100vw"
          alt="A lioness resting in long grass"
        />
      </div>
      <Logo />
      <div className="story-caption">
        <h2 data-audit="story-title">Amani means peace</h2>
        <div className="row">
          <p>
            After retiring early, Edward and Lilian Mrosso opened a lodge near
            Arusha with Edward’s brothers, Charles and Samwel. They called it
            Amani, the Swahili word for peace.
          </p>
          <Action href="/our-story">Read our story</Action>
        </div>
      </div>
    </section>
  );
}
function Dining() {
  const restaurants = [
    {
      slug: "olduvai",
      name: "Olduvai",
      region: "Ngorongoro",
      copy: "A hot lunch every day, on the road to the Serengeti.",
      photo: {
        hash: "3d2e1ef81376fcf60c2e8cb23909156d41c1d260",
        image: "The covered viewing deck overlooking Olduvai Gorge",
      },
    },
    {
      slug: "farmhouse",
      name: "Farmhouse",
      region: "Arusha",
      copy: "High tea, buffets and picnics in the garden.",
      photo: {
        hash: "bdac6798273a1cb7ef625d50d257c4b82e3c7fc2",
        image: "Tables set for dinner at Farmhouse Restaurant",
      },
    },
  ];
  return (
    <section className="dining handoff-in handoff-out" id="dining" data-audit-section="dining">
      <div className="feature ink depth-track">
        <CollectionPhoto
          className="garden-back depth-layer"
          photo={{
            hash: "763334ffdabc8d99ee7eecb80d68120eee862038",
            image: "Lunch laid out on a garden table at Safari Lodge",
          }}
        />
        <h2 className="depth-layer">Come hungry</h2>
        <CollectionPhoto
          className="garden-flowers depth-layer"
          photo={{ hash: "763334ffdabc8d99ee7eecb80d68120eee862038", image: "" }}
        />
        <div className="row">
          <div>
            <h3 className="subtitle">Lunch in the garden at Safari Lodge</h3>
            <p>In Arusha, on a coffee estate, for guests and visitors</p>
          </div>
          <PlanLink light property={properties[3].name} label="Plan your stay" />
        </div>
      </div>
      <div className="restaurants">
        {restaurants.map(({ slug, name, region, copy, photo }) => (
          <a key={slug} href={`/restaurants#${slug}`}>
            <div className="depth-track">
              <CollectionPhoto
                className="depth-photo"
                photo={photo}
                sizes="(max-width:43.75rem) 42vw,25vw"
              />
              <Icon name="open" size={52} />
            </div>
            <div>
              <b>{region}</b>
              <h3>
                {name} <br />
                Restaurant
              </h3>
              <p>{copy}</p>
            </div>
          </a>
        ))}
      </div>
    </section>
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
      url: new URL(stayUrl(i), canonical).href,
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
      <main className="collection-home">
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
