import { PUBLIC_ORIGIN } from "@/lib/siteOrigin";

/**
 * /robots.txt: crawl the public site, stay out of the team backend and the API.
 *
 * @returns {import("next").MetadataRoute.Robots}
 */
export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/adminmadar/", "/api/"],
    },
    sitemap: `${PUBLIC_ORIGIN}/sitemap.xml`,
    host: PUBLIC_ORIGIN,
  };
}
