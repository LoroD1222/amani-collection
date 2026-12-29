import "./restaurants.css";
import { Detail } from "@/components/Detail";
import { Dining } from "@/components/rebuild/Listings";
import { details } from "@/components/routes";
export const metadata = details("restaurants");
export default function Page() {
  return (
    <Detail id="restaurants">
      <Dining />
    </Detail>
  );
}
