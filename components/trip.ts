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
