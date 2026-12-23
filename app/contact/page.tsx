import { Detail, Cover } from "@/components/Detail";
import { Action } from "@/components/Media";
import { RequestForm } from "@/components/RequestForm";
import { contact, whatsApp } from "@/components/content";
import { details } from "@/components/routes";
import { roomNames, seasons, type Query } from "@/components/trip";
import questions from "@/components/detail-questions.json";
export const metadata = details("contact");
export default async function Contact({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  const q = await searchParams,
    stay = q.stay === "eserian";
  const room = roomNames.find((n) => n === q.room) || roomNames[0],
    season = seasons.find((n) => n === q.season) || seasons[0];
  return (
    <Detail id="contact">
      <Cover title="Say hello" cutout="lions-cut">
        <div>
          <p className="lead">WhatsApp is the fastest way to reach us</p>
          <Action href={whatsApp}>Chat on WhatsApp</Action>
        </div>
        <div className="channels">
          <div>
            <small>Call</small>
            <a href="tel:+255742136679">+255 742 136 679</a>
          </div>
          <div>
            <small>Book a stay</small>
            <a href={"mailto:" + contact}>{contact}</a>
          </div>
          <div>
            <small>Anything else</small>
            <a href="mailto:info@amanicollections.com">
              info@amanicollections.com
            </a>
          </div>
        </div>
      </Cover>
      <section
        className="spread cream write"
        data-audit-section="write"
        id="write"
      >
        <div>
          <h2>Or write to us</h2>
          <p>
            Tell us roughly when you’d like to come and who with. You don’t need
            a plan, that’s our job.
          </p>
          <div>
            <h3>Our office</h3>
            <p>
              Old Dodoma Road, Mringa, Arusha, Tanzania. Visits are by
              appointment.
            </p>
          </div>
        </div>
        <RequestForm
          stay={stay}
          room={stay ? room : ""}
          season={stay ? season : ""}
        />
      </section>
      <section
        className="spread ink ask"
        id="questions"
        data-audit-section="questions"
      >
        <div>
          <h2>
            Before
            <br />
            you ask
          </h2>
          <p>The things people ask us most.</p>
        </div>
        <div>
          {["Your stay", "Getting here", "Prices"].map((label, i) => (
            <div key={label}>
              <h3>{label}</h3>
              {questions.slice([0, 4, 6][i], [4, 6, 9][i]).map(([q, a], j) => (
                <details key={q} open={i === 0 && j === 0}>
                  <summary>{q}</summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          ))}
        </div>
      </section>
    </Detail>
  );
}
