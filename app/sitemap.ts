import { pages, searchable } from "@/components/routes";
import type { MetadataRoute } from "next";
import { canonical, indexable } from "./site";
export default function sitemap(): MetadataRoute.Sitemap {
  return indexable
    ? [
        { url: canonical },
        ...Object.keys(pages)
          .filter(searchable)
          .map((id) => ({ url: canonical + id })),
      ]
    : [];
}
