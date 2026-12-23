import { Detail, Cover } from "@/components/Detail";
import { Action } from "@/components/Media";
import { details } from "@/components/routes";
export const metadata = details("thank-you");
export default function Thanks() {
  return (
    <Detail id="thank-you">
      <Cover photo="thanks" title="Asante">
        <div>
          <p className="lead">That’s thank you in Swahili.</p>
          <p>Test complete. No enquiry was sent or saved.</p>
        </div>
        <Action href="/">Back to the home page</Action>
      </Cover>
    </Detail>
  );
}
