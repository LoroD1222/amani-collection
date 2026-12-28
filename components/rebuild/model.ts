export type PhotoSlot = { hash: string; image: string };
export type Section = {
  id: string;
  name: string;
  text: string[];
  photos: PhotoSlot[];
};
export type Option = { name: string; text: string[]; photos: PhotoSlot[] };
export type StayDesign = {
  sections: Section[];
  options: Record<string, Option[]>;
};
export const anchor = (name: string) =>
  name
    .toLowerCase()
    .replaceAll("’", "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-$/, "");
