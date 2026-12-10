import { sitemapEntries } from "@/lib/seo";

/**
 * /sitemap.xml: every indexable page in both languages, plus one entry per
 * article and per news item, each with its real last-modified date and its
 * other-language version. Built from the same lists the pages use
 * (lib/seo.js, lib/articles.js, lib/news.js), so a new article or news item
 * appears here as soon as it is published.
 * Left out on purpose: /links (noindex), the team backend (/adminmadar), the
 * API, the coverage form and the not-found catch-all.
 *
 * @returns {import("next").MetadataRoute.Sitemap}
 */
export default function sitemap() {
  return sitemapEntries();
}
