import { ARTICLES } from "@/lib/articles";
import { PUBLIC_ORIGIN } from "@/lib/siteOrigin";

/**
 * /sitemap.xml: every public page plus one entry per article.
 * The team backend (/adminmadar), the API, the internal coverage form and the
 * not-found catch-all are left out on purpose.
 *
 * @returns {import("next").MetadataRoute.Sitemap}
 */
export default function sitemap() {
  const buildTime = new Date();

  const pages = [
    { path: "/", changeFrequency: "weekly", priority: 1.0 },
    { path: "/articles", changeFrequency: "weekly", priority: 0.9 },
    { path: "/news", changeFrequency: "weekly", priority: 0.9 },
    { path: "/about", changeFrequency: "monthly", priority: 0.7 },
    { path: "/join", changeFrequency: "monthly", priority: 0.7 },
    { path: "/contact", changeFrequency: "monthly", priority: 0.7 },
    { path: "/links", changeFrequency: "monthly", priority: 0.7 },
  ].map(({ path, changeFrequency, priority }) => ({
    url: PUBLIC_ORIGIN + (path === "/" ? "" : path),
    lastModified: buildTime,
    changeFrequency,
    priority,
  }));

  const articles = ARTICLES.map((article) => ({
    url: `${PUBLIC_ORIGIN}/articles/${article.slug}`,
    lastModified: article.date ? new Date(article.date) : buildTime,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  return [...pages, ...articles];
}
