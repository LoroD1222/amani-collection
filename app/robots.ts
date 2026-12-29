import type { MetadataRoute } from "next";
import { canonical, indexable } from "./site";
export default function robots(): MetadataRoute.Robots {
  return indexable
    ? {
        rules: { userAgent: "*", allow: "/", disallow: "/api/" },
        sitemap: canonical + "sitemap.xml",
      }
    : {
        rules: [
          ...(process.env.VERCEL_ENV === "production"
            ? [
                {
                  userAgent: [
                    "WhatsApp",
                    "facebookexternalhit",
                    "Facebot",
                    "Twitterbot",
                    "LinkedInBot",
                    "Slackbot-LinkExpanding",
                  ],
                  allow: "/",
                  disallow: "/api/",
                },
              ]
            : []),
          { userAgent: "*", disallow: "/" },
        ],
      };
}
