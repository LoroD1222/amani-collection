import { Detail, Cover } from "@/components/Detail";
import { details } from "@/components/routes";
export const metadata = details("privacy-policy");
export default function Privacy() {
  return (
    <Detail id="privacy-policy">
      <Cover title="Privacy">
        <p>Last updated 1 July 2026</p>
      </Cover>
      <section data-audit-section="policy" className="policy spread">
        <nav aria-label="On this page">
          <h2>On this page</h2>
          <a href="#company">Who we are</a>
          <a href="#collection">What we may collect</a>
          <a href="#use">How we use it</a>
          <a href="#marketing">Marketing</a>
          <a href="#credits">Photo and map credits</a>
        </nav>
        <div>
          <article id="company">
            <h2>Who we are</h2>
            <p>
              Amani Collection runs lodges, camps and restaurants in Tanzania,
              and the travel services around them. In this policy, “we” means
              Amani Collection and the people and places that work under its
              name.
            </p>
          </article>
          <article id="collection">
            <h2>What we may collect</h2>
            <p>What you tell us when you ask a question or book:</p>
            <ul>
              <li>Your name, email and phone or WhatsApp number</li>
              <li>The country you live in</li>
              <li>Your travel dates and how many of you there are</li>
              <li>Food, access or other special requests</li>
              <li>Payment details, where needed</li>
            </ul>
          </article>
          <article id="use">
            <h2>How we use it</h2>
            <p>
              To answer you, to check rooms and make your booking, and to look
              after you before, during and after your stay.
            </p>
          </article>
          <article id="marketing">
            <h2>Marketing</h2>
            <p>
              We only send offers if you’ve agreed or the law allows it. You can
              stop them at any time. We don’t sell your details for marketing.
            </p>
          </article>
          <article id="credits">
            <h2>Photo and map credits</h2>
            <p>
              Some trip planner photos come from Wikimedia Commons, by Arnold
              Tibaijuka, ArunprakashN92, Eric Kilby, George Lamson, Giles Laurent,
              LizaLotter, Rasheedhrasheed, Reginald Victor Runyoro, Richard Mortel,
              Timothy A. Gonsalves and Zenith4237 (CC BY and CC BY-SA).
            </p>
            <p>
              Land seen from the air: Sentinel-2 cloudless by EOX IT Services GmbH
              (contains modified Copernicus Sentinel data 2016), terrain from SRTM
              and Mapzen, roads © OpenStreetMap contributors.
            </p>
          </article>
          <p className="policy-note">
            Preview only. The full privacy policy is pending review.
          </p>
        </div>
      </section>
    </Detail>
  );
}
