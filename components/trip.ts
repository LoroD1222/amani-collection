import { regions, properties, safaris } from "./content";
export const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
export const limits = {
  nights: [1, 60],
  adults: [1, 30],
  children: [0, 30],
} as const;
export type Party = Record<keyof typeof limits, number>;
export type Trip = Party & {
  month: string;
  regions: string[];
  property: string;
  safari: string;
};
export function validTrip(data: Record<string, unknown>) {
  const stops = data.regions;
  return (
    Array.isArray(stops) &&
    stops.length > 0 &&
    stops.length <= 3 &&
    stops.every((s) => regions.includes(s)) &&
    new Set(stops).size === stops.length &&
    months.includes(String(data.month)) &&
    typeof data.month === "string" &&
    (!data.property || !data.safari) &&
    (data.property === "" ||
      properties.some((p) => p.name === data.property)) &&
    (data.safari === "" || safaris.some((s) => s[0] === data.safari)) &&
    Object.entries(limits).every(([key, [min, max]]) => {
      const n = data[key];
      return (
        typeof n === "number" && Number.isInteger(n) && n >= min && n <= max
      );
    }) &&
    Number(data.nights) >= stops.length
  );
}

export type Query = Record<string, string | string[] | undefined>;
export function readTrip(q: Query): Trip | null {
  const { month, property = "", safari = "" } = q;
  if (
    typeof month !== "string" ||
    typeof property !== "string" ||
    typeof safari !== "string" ||
    typeof q.regions !== "string"
  )
    return null;
  const trip = {
    month,
    property,
    safari,
    regions: q.regions.split(","),
    nights: Number(q.nights),
    adults: Number(q.adults),
    children: Number(q.children),
  };
  return validTrip(trip) ? trip : null;
}
export const roomNames = [
  "King suite",
  "Twin with a view",
  "King room",
  "Twin room",
];
export const seasons = ["Low", "High", "Peak"];
export function validContact(d: Record<string, unknown>) {
  return (
    typeof d.message === "string" &&
    !!d.message.trim() &&
    ((d.property === "" && d.room === "" && d.season === "") ||
      (d.property === "Eserian Ngorongoro" &&
        typeof d.room === "string" &&
        roomNames.includes(d.room) &&
        typeof d.season === "string" &&
        seasons.includes(d.season)))
  );
}
