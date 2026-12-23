import type { MetadataRoute } from "next";
import { canonical, indexable } from "./site";
export default function sitemap(): MetadataRoute.Sitemap {
  return indexable ? [{ url: canonical }] : [];
}
