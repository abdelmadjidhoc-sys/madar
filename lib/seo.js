/**
 * Search-engine metadata for the public site, in one place: canonical URLs,
 * hreflang alternates, Open Graph / Twitter tags, the page registry the
 * sitemap is built from, and the JSON-LD structured data.
 * Server only (reads image sizes from /public).
 */
import { MADAR_CONTENT, MADAR_LINKS } from "@/lib/content";
import { ARTICLES } from "@/lib/articles";
import { NEWS } from "@/lib/news";
import { PUBLIC_ORIGIN } from "@/lib/siteOrigin";
import { imageSize } from "@/lib/imageSize";
import { articleHasPage, localePath } from "@/lib/locale";

const SITE_NAME = "Madar | مدار";
const OG_LOCALE = { ar: "ar_QA", en: "en_US" };
const DEFAULT_IMAGE = "/assets/images/og-image.png";

/** Icon links for every page (files in /public, made by scripts/generate-icons.js). */
export const SITE_ICONS = {
  icon: [
    { url: "/favicon.ico", sizes: "48x48" },
    { url: "/icon-96.png", type: "image/png", sizes: "96x96" },
    { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
    { url: "/assets/images/favicon.svg", type: "image/svg+xml" },
  ],
  apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
};

/** Absolute URL of a site path on the public domain (no trailing slash). */
export function absoluteUrl(path) {
  return PUBLIC_ORIGIN + (path === "/" ? "" : path);
}

/** The latest of several dates ("YYYY-MM-DD" or ISO time), as an ISO string. */
function latest(...dates) {
  return new Date(Math.max(...dates.filter(Boolean).map((d) => new Date(d).getTime()))).toISOString();
}

const newestArticle = () => latest(...ARTICLES.map((a) => a.updated || a.date));
const newestNews = () => latest(...NEWS.map((n) => n.updated || n.date));

/**
 * The fixed pages. `ns` is the page's section in lib/content.js, where its
 * title and description live in both languages.
 * `updated` is the day the page's own content last changed: change it when
 * you edit the page, it becomes <lastmod> in the sitemap. Pages that list
 * articles or news also move forward by themselves when a new item is added.
 */
export const PAGES = {
  home: { path: "/", ns: "meta", titleKey: "title", descriptionKey: "description", updated: () => latest("2026-12-05", newestArticle()), priority: 1.0, changeFrequency: "weekly" },
  articles: { path: "/articles", ns: "articlesPage", descriptionKey: "intro", updated: () => latest("2026-12-01", newestArticle()), priority: 0.9, changeFrequency: "weekly" },
  news: { path: "/news", ns: "newsPage", updated: () => latest("2026-12-10", newestNews()), priority: 0.9, changeFrequency: "weekly" },
  about: { path: "/about", ns: "aboutPage", updated: () => latest("2026-12-01"), priority: 0.7, changeFrequency: "monthly" },
  contact: { path: "/contact", ns: "sessionPage", updated: () => latest("2026-12-05"), priority: 0.7, changeFrequency: "monthly" },
  join: { path: "/join", ns: "joinPage", updated: () => latest("2026-12-05"), priority: 0.7, changeFrequency: "monthly" },
  // Not for search engines: a link-in-bio page and a form shared by link only.
  links: { path: "/links", ns: "linksPage", robots: { index: false, follow: true } },
  coverageForm: { path: "/coverage-form", ns: "coverageFormPage", robots: { index: false, follow: false } },
};

/**
 * Complete metadata for one page in one language. Every page calls this, so
 * each gets a self-referencing canonical, hreflang links to every language it
 * exists in (x-default is the Arabic page) and full Open Graph / Twitter tags.
 *
 *   path       the page's path without the /en prefix
 *   languages  the languages the page exists in (default: both)
 *   robots     set for pages kept out of search; they get no hreflang links
 *   image      cover under /public (default: the site's share image)
 *   article    { publishedTime, modifiedTime, authors } makes og:type "article"
 */
export function pageMetadata({ lang, path, title, description, ogTitle, keywords, robots, languages = ["ar", "en"], image, imageAlt, article }) {
  const url = absoluteUrl(localePath(lang, path));
  const indexable = !robots || robots.index !== false;

  const alternates = { canonical: url };
  if (indexable) {
    // One link per language the page exists in; x-default is the Arabic page.
    alternates.languages = Object.fromEntries(languages.map((l) => [l, absoluteUrl(localePath(l, path))]));
    alternates.languages["x-default"] = absoluteUrl(localePath(languages.includes("ar") ? "ar" : languages[0], path));
  }

  const imagePath = image || DEFAULT_IMAGE;
  const size = imageSize(imagePath);
  const ogImage = { url: absoluteUrl(imagePath), alt: imageAlt || ogTitle || title, ...(size || {}) };
  const otherLocales = languages.filter((l) => l !== lang).map((l) => OG_LOCALE[l]);

  return {
    title,
    description,
    keywords,
    robots,
    alternates,
    openGraph: {
      type: article ? "article" : "website",
      url,
      siteName: SITE_NAME,
      title: ogTitle || title,
      description,
      images: [ogImage],
      locale: OG_LOCALE[lang],
      ...(otherLocales.length ? { alternateLocale: otherLocales } : {}),
      ...(article || {}),
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle || title,
      description,
      images: [ogImage.url],
    },
  };
}

/** Metadata for one of the fixed pages in PAGES. */
export function staticPageMetadata(key, lang) {
  const page = PAGES[key];
  const text = MADAR_CONTENT[lang][page.ns];
  return pageMetadata({
    lang,
    path: page.path,
    title: text[page.titleKey || "metaTitle"],
    description: text[page.descriptionKey || "metaDescription"],
    robots: page.robots,
  });
}

/** Defaults set by the two public layouts (icons, manifest, base URL). */
export function siteLayoutMetadata(lang) {
  return {
    // The public domain: makes every relative metadata URL absolute.
    metadataBase: new URL(PUBLIC_ORIGIN),
    title: MADAR_CONTENT[lang].meta.title,
    description: MADAR_CONTENT[lang].meta.description,
    icons: SITE_ICONS,
    manifest: "/manifest.webmanifest",
  };
}

/* ---------- Articles and news ---------- */

/** "YYYY-MM-DD" (a day in Qatar) or an ISO time, as a full ISO 8601 time. */
function isoTime(date) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date + "T00:00:00+03:00" : date;
}

function articleAuthorName(article, lang) {
  return (article.author && (article.author[lang] || article.author.ar || article.author.en)) || MADAR_CONTENT[lang].brand.name;
}

/** The languages an article has its own page in. */
export function articleLanguages(article) {
  return ["ar", "en"].filter((lang) => articleHasPage(article, lang));
}

export function articleMetadata(article, lang) {
  const v = article[lang] || article.ar || article.en;
  const suffix = " | " + MADAR_CONTENT[lang].brand.name;
  return pageMetadata({
    lang,
    path: "/articles/" + article.slug,
    languages: articleLanguages(article),
    title: v.metaTitle || v.title + suffix,
    ogTitle: v.title,
    description: v.metaDescription || v.excerpt,
    keywords: v.keywords,
    image: article.cover,
    imageAlt: v.coverAlt || v.title,
    article: {
      publishedTime: isoTime(article.date),
      modifiedTime: isoTime(article.updated || article.date),
      authors: [articleAuthorName(article, lang)],
    },
  });
}

export function newsMetadata(item, lang) {
  return pageMetadata({
    lang,
    path: "/news/" + item.slug,
    title: item.title + " | " + MADAR_CONTENT[lang].brand.name,
    ogTitle: item.title,
    description: item.excerpt,
    image: item.image,
    imageAlt: item.title,
    article: {
      publishedTime: isoTime(item.date),
      modifiedTime: isoTime(item.updated || item.date),
      authors: [MADAR_CONTENT[lang].brand.name],
    },
  });
}

/* ---------- Sitemap ---------- */

/**
 * Every indexable page: one entry per language version, each listing all its
 * language versions (xhtml:link alternates in sitemap.xml).
 */
export function sitemapEntries() {
  const entries = [];

  function add(path, languages, lastModified, extra) {
    const alternates =
      languages.length > 1
        ? { languages: Object.fromEntries(languages.map((l) => [l, absoluteUrl(localePath(l, path))])) }
        : undefined;
    for (const lang of languages) {
      entries.push({ url: absoluteUrl(localePath(lang, path)), lastModified, ...extra, ...(alternates ? { alternates } : {}) });
    }
  }

  for (const page of Object.values(PAGES)) {
    if (page.robots) continue;
    add(page.path, ["ar", "en"], page.updated(), { changeFrequency: page.changeFrequency, priority: page.priority });
  }
  for (const article of ARTICLES) {
    add("/articles/" + article.slug, articleLanguages(article), isoTime(article.updated || article.date), { changeFrequency: "monthly", priority: 0.8 });
  }
  for (const item of NEWS) {
    add("/news/" + item.slug, ["ar", "en"], isoTime(item.updated || item.date), { changeFrequency: "monthly", priority: 0.6 });
  }
  return entries;
}

/* ---------- JSON-LD structured data ---------- */

const ORGANIZATION_ID = PUBLIC_ORIGIN + "/#organization";

/** Madar itself. The logo is the square icon (512x512 PNG). */
export function organizationLd() {
  return {
    "@type": "Organization",
    "@id": ORGANIZATION_ID,
    name: "مدار",
    alternateName: "Madar",
    url: PUBLIC_ORIGIN,
    logo: { "@type": "ImageObject", url: PUBLIC_ORIGIN + "/icon-512.png", width: 512, height: 512 },
    sameAs: [MADAR_LINKS.instagram, MADAR_LINKS.tiktok, MADAR_LINKS.youtube, MADAR_LINKS.threads],
  };
}

/** Home page: the organization and the website. */
export function homeLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      organizationLd(),
      {
        "@type": "WebSite",
        "@id": PUBLIC_ORIGIN + "/#website",
        name: "مدار",
        alternateName: "Madar",
        url: PUBLIC_ORIGIN,
        inLanguage: ["ar", "en"],
        publisher: { "@id": ORGANIZATION_ID },
      },
    ],
  };
}

/** Breadcrumb trail. `trail` is a list of [name, path] pairs, path without the /en prefix. */
export function breadcrumbLd(lang, trail) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map(([name, path], i) => ({
      "@type": "ListItem",
      position: i + 1,
      name,
      item: absoluteUrl(localePath(lang, path)),
    })),
  };
}

function postLd(type, { lang, path, headline, description, image, date, updated, author }) {
  const url = absoluteUrl(localePath(lang, path));
  return {
    "@context": "https://schema.org",
    "@type": type,
    headline,
    description,
    ...(image ? { image: [absoluteUrl(image)] } : {}),
    datePublished: isoTime(date),
    dateModified: isoTime(updated || date),
    author,
    publisher: organizationLd(),
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    url,
    inLanguage: lang,
  };
}

export function articleLd(article, lang) {
  const v = article[lang] || article.ar || article.en;
  const text = MADAR_CONTENT[lang];
  const path = "/articles/" + article.slug;
  const named = article.author && (article.author[lang] || article.author.ar || article.author.en);
  return [
    postLd("Article", {
      lang,
      path,
      headline: v.title,
      description: v.metaDescription || v.excerpt,
      image: article.cover,
      date: article.date,
      updated: article.updated,
      author: named ? { "@type": "Person", name: named } : organizationLd(),
    }),
    breadcrumbLd(lang, [
      [text.nav.home, "/"],
      [text.nav.articles, "/articles"],
      [v.title, path],
    ]),
  ];
}

export function newsLd(item, lang) {
  const text = MADAR_CONTENT[lang];
  const path = "/news/" + item.slug;
  return [
    postLd("NewsArticle", {
      lang,
      path,
      headline: item.title,
      description: item.excerpt,
      image: item.image,
      date: item.date,
      updated: item.updated,
      author: organizationLd(),
    }),
    breadcrumbLd(lang, [
      [text.nav.home, "/"],
      [text.nav.news, "/news"],
      [item.title, path],
    ]),
  ];
}
