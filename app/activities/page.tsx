import { Detail, Cover, Picture, SceneCard } from "@/components/Detail";
import { Action } from "@/components/Media";
import { details } from "@/components/routes";
export const metadata = details("activities");
export default function Activities() {
  return (
    <Detail id="activities">
      <Cover title="Days out" photo="balloonSky" mask>
        <p className="lead">
          In the air, on foot, or with a coffee in hand. Here’s what there is to
          do, place by place.
        </p>
        <nav aria-label="Jump to a place">
          <a href="#serengeti">Serengeti</a>
          <a href="#ngorongoro">Ngorongoro</a>
          <a href="#arusha">Arusha</a>
        </nav>
      </Cover>
      <section className="spread" id="serengeti" data-audit-section="serengeti">
        <div className="split">
          <h2>The Serengeti</h2>
          <p>
            Stay at Lamai, Lobo Lodge or Lobo Camp to be close to all of this.
          </p>
        </div>
        <div className="mosaic-days">
          <SceneCard
            photo="crossing"
            title="The river crossings"
            text="Thousands of wildebeest swim the Mara, a short way from Lamai Camp."
            note="Usually July to October"
          />
          <SceneCard
            photo="driveDetail"
            title="Game drives"
            text="Out with the first light, when the cats are still about."
            note="With our own guides"
          />
          <SceneCard
            photo="balloonRide"
            title="Balloon safari"
            text="Float over the plains, then land to a champagne breakfast."
            note="Extra, so book ahead"
          />
          <SceneCard
            photo="walkingGiraffes"
            title="Walking safari"
            text="On foot with an armed ranger, at the pace of the bush."
            note="Ask us when you book"
          />
        </div>
      </section>
      <section
        className="spread ink"
        id="ngorongoro"
        data-audit-section="ngorongoro"
      >
        <div className="split">
          <h2>Ngorongoro</h2>
          <p>
            If you stay at Eserian, everything here is already in the price.
          </p>
        </div>
        <div className="mosaic-days">
          <SceneCard
            photo="craterElephant"
            title="Into the crater"
            text="Lions, elephants, rhinos and flamingos, one hour from the lodge."
            note="Included at Eserian"
          />
          <SceneCard
            photo="gorgeView"
            title="Olduvai Gorge"
            text="Stand over the place where fossils changed what we know about our beginnings."
            note="The drive is included at Eserian"
          />
          <SceneCard
            photo="nightDinner"
            title="Dinner in the bush"
            text="A lantern-lit table under the stars."
            note="Included at Eserian"
          />
          <SceneCard
            photo="sunsetDrinks"
            title="Sundowners"
            text="Cold drinks in hand as the sky turns."
            note="Included at Eserian"
          />
        </div>
        <p>
          There are also guided walks on Makarot Hill and visits to a Maasai
          village. Just ask when you arrive.
        </p>
      </section>
      <section className="spread cream" id="arusha" data-audit-section="arusha">
        <div className="split">
          <h2>Arusha</h2>
          <p>Slow days before the parks, or after them.</p>
        </div>
        <div className="feature-pair">
          <Picture
            name="coffeeRoast"
            alt="Guests roasting coffee at the estate"
          />
          <div className="editorial-list">
            <div>
              <h3>Roast your own coffee</h3>
              <p>
                Safari Lodge sits on a coffee estate. Walk the rows, roast the
                beans, drink the result. It’s free if you’re staying.
              </p>
            </div>
            <div>
              <h3>Ride through the estate</h3>
              <p>Guided bike rides on the farm tracks around the lodge.</p>
            </div>
            <div>
              <h3>Walk with a guide</h3>
              <p>
                Birds, trees and local stories. Free at the Farmhouse, on
                request at the lodge.
              </p>
            </div>
            <div>
              <h3>Do nothing by the pool</h3>
              <p>Both places have one. Nobody will judge you.</p>
            </div>
          </div>
        </div>
      </section>
      <section className="detail-end split" data-audit-section="plan">
        <h2>Can’t choose? Tell us what you love.</h2>
        <Action href="/#plan-your-trip">Plan your trip</Action>
      </section>
    </Detail>
  );
}
