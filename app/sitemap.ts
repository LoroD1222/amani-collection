import { properties } from "@/components/content";
import { pages, searchable } from "@/components/routes";
import type { MetadataRoute } from "next";
import { canonical, indexable } from "./site";
export default function sitemap(): MetadataRoute.Sitemap {
  return indexable
    ? [
        { url: canonical },
        { url: canonical + "plan-your-trip" },
        ...properties.filter(p=>p.id!=="eserian").map(p=>({url:canonical+"properties/"+p.slug})),
        ...Object.keys(pages)
          .filter(searchable)
          .map((id) => ({ url: canonical + id })),
      ]
    : [];
}
