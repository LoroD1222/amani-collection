import Image from "next/image";
import { SectionMotion } from "./SectionMotion";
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
}: {
  detail?: boolean;
}) {
  return (
    <footer data-audit-section="footer" className="ink" id="footer">
      <SectionMotion />
      <div className="karibu drift-scene">
        <h2>Karibu</h2>
        <Photo
          name="giraffes"
          className="drift-art"
          sizes="(max-width:43.75rem) 44.4375rem,100vw"
        />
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
          <a href="/safaris">
            Safaris
          </a>
          {navigation.slice(1).map(([name, id]) => (
            <a key={id} href={destination(id, detail)}>
              {name}
            </a>
          ))}
          <a href="/plan-your-trip">Plan your trip</a>
          <a href="/your-route">Your route</a>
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
        <div className="footer-copyright">
          <small>© 2026 Amani Collection</small>
          <a
            className="footer-credit"
            href="https://www.safaridigital.co.tz/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Website by Safari Digital"
          >
            <span>Website by</span>
            <Image
              src="/media/safari-digital-elephant.svg"
              alt=""
              width={317}
              height={248}
            />
          </a>
        </div>
        <a href="/privacy-policy">Privacy policy</a>
      </div>
    </footer>
  );
}
