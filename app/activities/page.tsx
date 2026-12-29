import "./activities.css";
import { Detail } from "@/components/Detail";
import { Activities } from "@/components/rebuild/Listings";
import { details } from "@/components/routes";
export const metadata = details("activities");
export default function Page() {
  return (
    <Detail id="activities">
      <Activities />
    </Detail>
  );
}
