import { Action, Logo, Photo } from "./Media";
import {
  navigation,
  properties,
  stayUrl,
  contact,
  whatsApp,
  destination,
} from "./content";
export function Footer({
  detail = false,
  mapCredits = false,
}: {
  detail?: boolean;
  mapCredits?: boolean;
}) {
  return (
    <footer data-audit-section="footer" className="ink" id="footer">
      <div className="karibu">
        <h2>Karibu</h2>
        <Photo name="giraffes" sizes="(max-width:43.75rem) 44.4375rem,100vw" />
      </div>
      <div className="columns">
        <div>
          <a href={detail ? "/" : "#home"}>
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
          <a href={detail ? "/#ready-made-safaris" : "#ready-made-safaris"}>
            Safaris
          </a>
          {navigation.slice(1).map(([name, id]) => (
            <a key={id} href={destination(id, detail)}>
              {name}
            </a>
          ))}
          <a href="/contact#questions">Questions</a>
        </nav>
        <div>
          <h3>
            <a href="/contact">Talk to us</a>
          </h3>
          <a href="tel:+255742136679">+255 742 136 679</a>
          <a href={"mailto:" + contact}>{contact}</a>
          <a href={detail ? "/#locations" : "#locations"}>
            Old Dodoma Road, Mringa, Arusha
          </a>
        </div>
      </div>
      <div className="legal row">
        <small>© 2026 Amani Collection</small>
        <a href="/privacy-policy">Privacy policy</a>
      </div>
      {mapCredits && (
        <p className="map-credits">
          Some photos on this page come from Wikimedia Commons, by Arnold
          Tibaijuka, ArunprakashN92, Eric Kilby, George Lamson, Giles Laurent,
          LizaLotter, Rasheedhrasheed, Reginald Victor Runyoro, Richard Mortel,
          Timothy A. Gonsalves and Zenith4237 (CC BY and CC BY-SA). Land seen
          from the air: Sentinel-2 cloudless by EOX IT Services GmbH (contains
          modified Copernicus Sentinel data 2016), terrain from SRTM and Mapzen,
          roads © OpenStreetMap contributors.
        </p>
      )}
    </footer>
  );
}
