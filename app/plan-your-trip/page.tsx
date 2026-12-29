import { Footer } from "@/components/Footer";
import { TripBuilder } from "@/components/rebuild/TripBuilder";
import { socialMetadata } from "@/components/routes";
import { canonical } from "../site";
import "./planner.css";

const title = "Plan your trip | Amani Collection";
const description =
  "Choose your lodges, travel month and activities for a Tanzania safari.";
const url = canonical + "plan-your-trip";
export const metadata = {
  title,
  description,
  alternates: { canonical: url },
  ...socialMetadata(title, description, "/plan-your-trip", "plan-your-trip"),
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ stay?: string }>;
}) {
  return (
    <>
      <main className="trip-planner">
        <TripBuilder stay={(await searchParams).stay || ""} />
      </main>
      <Footer detail mapCredits />
    </>
  );
}
