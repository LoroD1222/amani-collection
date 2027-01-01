import { LodgeReviews } from "./LodgeReviews";
import {
  LamaiSeason,
  LamaiSunset,
  LamaiFire,
  LamaiReviews,
  RelatedStays,
} from "./LamaiSections";
import { SectionTabs } from "./SectionTabs";
import { StayDishes } from "./StayDishes";
import { getArt, StayArt } from "./StayArt";
import { notFound } from "next/navigation";
import { Menu, QuickActions } from "../Hero";
import { Footer } from "../Footer";
import { Action, Logo } from "../Media";
import { properties, stayUrl, whatsApp } from "../content";
import "@/app/eserian.css";
import "@/app/safari-lodge.css";
import "@/app/lobo-lodge.css";
import "@/app/lobo-camp.css";
import catalog from "./stays.json";
import { anchor, type StayDesign, type Section } from "./model";
import { Picture, PictureSource } from "./Picture";
import { featurePhotoCrops, relatedStayCrops } from "./photo-crops";
import {
  StayControls,
  Book,
  Prices,
  Photos,
  Rooms,
  Questions,
  FeatureOptions,
} from "./StayControls";
export const stays: Record<string, StayDesign> = catalog;
function Facts({ lines }: { lines: string[] }) {
  return (
    <dl className="fact-grid">
      {lines.map(
        (label, i) =>
          i % 2 === 0 && (
            <div key={i}>
              <dt>{label}</dt>
              <dd>{lines[i + 1]}</dd>
            </div>
          ),
      )}
    </dl>
  );
}
function SectionBody({ s, stay }: { s: Section; stay: StayDesign }) {
  const o = stay.options,
    t = s.text;
  const lamai = stay === stays["amani-lamai-luxury-camp"];
  const farmhouse = stay === stays["amani-farmhouse"];
  const eserian = stay === stays["eserian-ngorongoro"];
  const safariLodge = stay === stays["amani-safari-lodge"];
  const lobo = stay === stays["lobo-luxury-lodge"];
  const camp = stay === stays["lobo-camp"];
  const lodgeFeatures = farmhouse || eserian || safariLodge || lobo || camp;
  if (camp && s.name === "Dinner in the bush")
    return <StayDishes property="Lobo Camp" section={s} options={o.food} />;
  if (camp && s.name === "Be one of the first")
    return (
      <div className="camp-opening">
        <div className="big-scene depth-track">
          <Picture photo={s.photos[0]} className="drift-photo" crops={featurePhotoCrops} />
          <h2>{t[0]}</h2>
        </div>
        <div className="camp-opening-copy">
          <p>{t[1]}</p>
          <div>
            <p>{t[2]}</p>
            <Book label={t[3]} />
          </div>
        </div>
      </div>
    );
  if (lobo && s.name === "Dinner on the plains")
    return <StayDishes property="Lobo Lodge" section={s} options={o.food} />;
  if (lobo && s.name === "The view is ready")
    return (
      <>
        <div className="big-scene lobo-view depth-track">
          <Picture photo={s.photos[0]} className="drift-photo" crops={featurePhotoCrops} />
          <h2>{t[0]}</h2>
          <Book label={t[1]} />
        </div>
        <div className="lobo-opening">
          {[2, 4].map((i) => (
            <div key={t[i]}>
              <h3>{t[i]}</h3>
              <p>{t[i + 1]}</p>
            </div>
          ))}
          <Book label={t[1]} />
        </div>
      </>
    );
  const illustrated = lamai || lodgeFeatures;
  if (safariLodge && s.name === "Lunch in the garden")
    return <StayDishes property="Safari Lodge" section={s} options={o.food} />;
  if (lodgeFeatures && /Stay for dinner|Lunch at Olduvai/.test(s.name))
    return (
      <StayDishes
        property={eserian ? "Eserian" : "Farmhouse"}
        section={s}
        options={o.food}
      />
    );
  if (lodgeFeatures && s.name === "Reviews")
    return (
      <LodgeReviews section={s} eserian={eserian} safariLodge={safariLodge} />
    );
  if (lodgeFeatures && s.name === "Other stays")
    return <RelatedStays section={s} />;
  if (lamai) {
    switch (s.name) {
      case "Lunch with a view":
        return <StayDishes property="Lamai" section={s} options={o.food} />;
      case "The crossing":
        return <LamaiSeason section={s} />;
      case "Sundowners":
        return <LamaiSunset section={s} />;
      case "By the fire, call to action":
        return <LamaiFire section={s} />;
      case "Reviews":
        return <LamaiReviews section={s} />;
      case "Other stays":
        return <RelatedStays section={s} />;
    }
  }
  if (s.name === "Overview") {
    const stop = t.indexOf("See all photos");
    const at = t.findIndex((v, i) => i > stop && /^At the /.test(v));
    const gallery =
      o.gallery
        ?.map((v) => ({ ...v.photos[0], image: v.text[0] }))
        .filter((p) => p.hash) || s.photos;
    return (
      <div className="stay-pad">
        <h2>{t[0]}</h2>
        <div className="overview-grid">
          <div>
            <p>{t[1]}</p>
            <p>{t[2]}</p>
          </div>
          <Facts
            lines={t.slice(3, stop).filter((v) => v !== "Artist’s impression")}
          />
        </div>
        <Photos
          photos={s.photos}
          artCaption={lobo ? "Artist’s impression" : undefined}
          all={gallery}
          mobileCover={camp ? gallery[0] : undefined}
          mobileAlternate={
            eserian ? gallery.find((p) => p.image === "The balcony") : undefined
          }
        />
        {camp && <small className="camp-photo-note">This is Lobo today</small>}
        {at >= 0 && (
          <div
            className={
              illustrated
                ? "overview-grid illustrated-amenities"
                : "overview-grid"
            }
          >
            <div>
              <h3>{t[at]}</h3>
              <p>{t[at + 1]}</p>
            </div>
            <Facts lines={t.slice(at + 2)} />
          </div>
        )}
      </div>
    );
  }
  if (["Rooms", "The tents", "The villas"].includes(s.name))
    return (
      <Rooms
        options={o.rooms || []}
        mobileBookLabel={
          lobo
            ? "Ask about the villas"
            : lamai
              ? "Ask about the tents"
              : undefined
        }
        heading={
          s.name === "The tents"
            ? "Step inside your tent"
            : s.name === "The villas"
              ? "Inside the villa"
              : "Choose your room"
        }
      />
    );
  if (s.name === "Prices")
    return (
      <div className="stay-pad sand">
        <Prices
          options={o.prices || []}
          section={s}
          illustrated={lodgeFeatures}
          seasonalMonths={safariLodge || lobo || camp}
        />
      </div>
    );
  if (s.name === "Questions")
    return (
      <div className="stay-pad faq-split">
        {(farmhouse || safariLodge) && (
          <Picture photo={s.photos[0]} className="faq-garden" />
        )}
        <div>
          <h2>{t[0]}</h2>
          <p>{t[1]}</p>
          <Action href={whatsApp} chat>
            Chat on WhatsApp
          </Action>
        </div>
        <div>
          <Questions
            options={o.questions || []}
            labels={lodgeFeatures ? t.slice(3, 5) : undefined}
          />
        </div>
        {eserian && (
          <Picture
            photo={s.photos[0]}
            className="faq-wildlife"
          />
        )}
      </div>
    );
  if (s.name === "Other stays") {
    const related = properties.filter((p) => t.includes(p.name));
    return (
      <div className="stay-pad sand">
        <h2>{t[0]}</h2>
        <p>{t[1]}</p>
        <div className="related-grid depth-track">
          {related.map((p) => (
            <a href={stayUrl(properties.indexOf(p))} key={p.slug}>
              <Picture
                className="drift-photo"
                photo={s.photos.find((ph) => ph.image.includes(p.name))}
                crops={relatedStayCrops}
              />
              <div>
                <small>{p.area}</small>
                <h3>{p.name}</h3>
                <p>{p.intro}</p>
              </div>
            </a>
          ))}
        </div>
      </div>
    );
  }
  const group =
    s.name === "What’s included"
      ? "included"
      : s.name === "Things to do"
        ? "days"
        : s.name === "Getting here"
          ? "map"
          : /lunch|dinner/i.test(s.name)
            ? "food"
            : /Who lives|Lions for/i.test(s.name)
              ? "wildlife"
              : "";
  if (group && o[group]?.length)
    return (
      <FeatureOptions
        options={o[group]}
        section={s}
        group={group}
        illustratedStay={illustrated}
        safariLodge={safariLodge}
        lobo={camp ? "camp" : lobo ? "lodge" : undefined}
        lamai={lamai}
        farmhouse={farmhouse}
        eserian={eserian}
      />
    );
  if (s.name === "Reviews") {
    const quote = t.findIndex((v) => v.includes("“"));
    return (
      <>
        <div className="big-scene scene-feature depth-track">
          <Picture photo={s.photos[0]} className="drift-photo" />
          <h2>{t[0]}</h2>
        </div>
        <div className="guest-reviews">
          <p>
            <strong>{t[1]}</strong> · {t[2]}
          </p>
          <div>
            {t.slice(quote < 0 ? t.length : quote).map(
              (line, i, array) =>
                i % 3 === 0 && (
                  <figure key={line}>
                    <blockquote>{line}</blockquote>
                    <figcaption>
                      {array[i + 1]} · {array[i + 2]}
                    </figcaption>
                  </figure>
                ),
            )}
          </div>
        </div>
      </>
    );
  }
  if (/call to action|be one of the first/i.test(s.name)) {
    const action = t.find((v) =>
      /^(Plan your stay|Check dates|Ask about dates|Plan your trip)$/i.test(v),
    );
    return (
      <div className="big-scene stay-closing depth-track">
        <div className="closing-art">
          {farmhouse ? (
            <picture>
              <PictureSource
                media="(max-width: 43.75rem)"
                photo={s.photos[2]}
                sizes="110vw"
              />
              <Picture
                photo={s.photos[0]}
                className="drift-photo"
                autoSizes={false}
                sizes="110vw"
              />
            </picture>
          ) : (
            <Picture
              photo={s.photos[0]}
              className="drift-photo"
              autoSizes={!safariLodge}
              sizes={safariLodge ? "(max-width: 700px) 165vw, 124vw" : "100vw"}
              crops={
                eserian
                  ? [
                      {
                        media: "(max-width: 43.75rem)",
                        width: "100vw",
                        height: "clamp(20rem, 104vw, 34rem)",
                        scale: 1.08,
                      },
                      { width: "100vw", height: "56.6vw", scale: 1.08 },
                    ]
                  : undefined
              }
            />
          )}
        </div>
        {/closing picture|ready when you are/i.test(s.name) && (
          <span className="closing-mark">
            <Logo />
          </span>
        )}
        <div className="closing-copy">
          <h2>{t[0]}</h2>
          <div className="closing-row">
            <div>
              {t
                .slice(1)
                .filter((v) => v !== action)
                .map((v) => (
                  <p key={v}>{v}</p>
                ))}
            </div>
            <Book label={action || "Check dates"} />
            {eserian && (
              <span className="mobile-closing-contact">
                <Action href={whatsApp} chat>
                  Chat on WhatsApp
                </Action>
              </span>
            )}
          </div>
        </div>
      </div>
    );
  }
  const title = t.find((v) => v.length > 3) || s.name;
  return (
    <>
      <div className="big-scene depth-track">
        <Picture photo={s.photos[0]} className="drift-photo" />
        <div>
          <h2>{title}</h2>
        </div>
      </div>
      <div className="feature-options copy-columns">
        {t
          .filter(
            (v) =>
              v !== title &&
              !/^(Plan your stay|Check dates|Read all the reviews)$/.test(v),
          )
          .map((v, i) => (
            <p key={i}>{v}</p>
          ))}
      </div>
      {/call to action|be one of|view is ready/i.test(s.name) && (
        <div className="section-link">
          <Book />
        </div>
      )}
    </>
  );
}
export function StayPage({ slug }: { slug: string }) {
  const stay = stays[slug],
    p = properties.find((p) => p.slug === slug);
  if (!stay || !p) notFound();
  const [hero, , ...sections] = stay.sections;
  const art = getArt(slug),
    loc = hero.text.indexOf("Plan your trip") + 1;
  return (
    <StayControls
      name={p.name}
      rooms={stay.options.rooms || []}
      rates={stay.options.prices || []}
      photo={hero.photos[0]}
    >
      <a className="skip" href="#content">
        Skip to content
      </a>
      <main
        id="content"
        className={
          slug === "amani-lamai-luxury-camp"
            ? "new-stay illustrated-stay lamai-stay"
            : slug === "amani-farmhouse"
              ? "new-stay illustrated-stay lodge-features farmhouse-stay"
              : slug === "eserian-ngorongoro"
                ? "new-stay illustrated-stay lodge-features eserian-stay"
                : slug === "amani-safari-lodge"
                  ? "new-stay illustrated-stay lodge-features safari-lodge-stay"
                  : slug === "lobo-luxury-lodge"
                    ? "new-stay illustrated-stay lodge-features lobo-stay"
                    : slug === "lobo-camp"
                      ? "new-stay illustrated-stay lodge-features lobo-stay lobo-camp-stay"
                      : "new-stay"
        }
      >
        <section
          className="stay-hero ink drift-scene" data-drift-exit
          data-stay={slug}
          data-audit-section="hero"
        >
          <StayArt art={art} alt={hero.photos[0].image} />
          <Menu detail property={p.name} />
          <h1>
            <span>{art.desktop.title}</span>
            <span>{art.mobile.title}</span>
          </h1>
          <StayArt art={art} front />
          <div className="stay-booking-row">
            <div>
              {slug === "lobo-luxury-lodge" && (
                <small className="lobo-hero-caption">Artist’s impression</small>
              )}
              <h3>{hero.text[loc]}</h3>
              <p>{hero.text[loc + 1]}</p>
            </div>
            <div>
              <Book
                label={hero.text[loc + 2]}
                mobileLabel={
                  slug === "amani-lamai-luxury-camp"
                    ? "Ask for a price"
                    : undefined
                }
              />
              <Action tone="light" href={whatsApp} chat>
                Chat on WhatsApp
              </Action>
            </div>
          </div>
        </section>
        <SectionTabs>
          {stay.sections[1].text.slice(0, -1).map((label) => {
            const target = sections.find(
              (s) =>
                s.name === label ||
                (label === "Food" && /lunch|dinner/i.test(s.name)) ||
                (label === "Wildlife" && s.name === "Who lives here") ||
                (label === "Lions" && s.name === "Lions for neighbours"),
            );
            return (
              target && (
                <a key={label} href={"#" + anchor(target.name)}>
                  {label}
                </a>
              )
            );
          })}
          <span>{stay.sections[1].text.at(-1)}</span>
        </SectionTabs>
        {sections.map((s) => (
          <section
            className="drift-scene"
            id={anchor(s.name)}
            data-audit-section={anchor(s.name)}
            key={s.id}
          >
            <SectionBody s={s} stay={stay} />
          </section>
        ))}
      </main>
      <Footer detail />
      <QuickActions
        booking
        bookingLabel={
          slug === "amani-lamai-luxury-camp"
            ? "Ask for a price"
            : slug === "lobo-luxury-lodge" || slug === "lobo-camp"
              ? "Ask about dates"
              : undefined
        }
      />
    </StayControls>
  );
}
