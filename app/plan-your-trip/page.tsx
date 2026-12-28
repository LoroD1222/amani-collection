import { Footer } from "@/components/Footer";
import { TripBuilder } from "@/components/rebuild/TripBuilder";
import { canonical } from "../site";
export const metadata = {
  title: "Plan your trip | Amani Collection",
  description:
    "Choose your lodges, travel month and activities for a Tanzania safari.",
  alternates: { canonical: canonical + "plan-your-trip" },
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ stay?: string }>;
}) {
  return (
    <>
      <main>
        <TripBuilder stay={(await searchParams).stay || ""} />
      </main>
      <Footer detail />
    </>
  );
}
