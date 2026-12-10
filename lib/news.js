/**
 * Madar news items. Newest first, same order as news.items in lib/content.js
 * (which holds each item's title and excerpt in both languages).
 *
 * Each item:
 *   slug   URL part, /news/<slug> (lowercase latin, words joined by "-")
 *   date   when the news was first posted (ISO time, taken from the original
 *          Instagram post)
 *   updated  optional, when the item was last edited (defaults to `date`)
 *   image  cover under /public (4:5)
 *   url    the original Instagram post
 *
 * To add an item: put it at the top here and at the top of news.items (ar and
 * en) in lib/content.js. The page, the sitemap and the structured data pick
 * it up on the next deploy.
 */
import { MADAR_CONTENT } from "@/lib/content";

export const NEWS = [
  {
    slug: "alsadd-youth-partnership",
    date: "2026-10-09T18:06:26Z",
    image: "/assets/images/news/news-alsadd-partnership.jpg",
    url: "https://www.instagram.com/p/DeSHRq1u-UV/",
  },
  {
    slug: "alkhor-youth-committee-agreement",
    date: "2026-10-09T17:42:06Z",
    image: "/assets/images/news/news-alkhor-partnership.jpg",
    url: "https://www.instagram.com/p/DeSEfggO1YL/",
  },
  {
    slug: "national-career-guidance-program",
    date: "2026-09-27T17:43:33Z",
    image: "/assets/images/news/news-career-guidance-program.jpg",
    url: "https://www.instagram.com/p/DdzLHliO-Yo/",
  },
  {
    slug: "alwakrah-beach-cleanup",
    date: "2026-09-21T08:58:37Z",
    image: "/assets/images/news/news-1-beach-cleanup.jpg",
    url: "https://www.instagram.com/reel/DdiyRoOSCi_/",
  },
  {
    slug: "dialogue-session-what-era-are-we-living-in",
    date: "2026-09-23T20:21:40Z",
    image: "/assets/images/news/news-2-dialogue-session.jpg",
    url: "https://www.instagram.com/reel/DdpKCM8OY-6/",
  },
  {
    slug: "bilarabi-forum-qatar-foundation",
    date: "2026-09-22T04:42:23Z",
    image: "/assets/images/news/news-3-bilarabi-forum.jpg",
    url: "https://www.instagram.com/reel/Ddk5vyNsMya/",
  },
];

/** Every news item with its title and excerpt in `lang`. */
export function newsItems(lang) {
  const texts = MADAR_CONTENT[lang].news.items;
  return NEWS.map((item, i) => ({ ...item, ...texts[i] }));
}

/** One news item in `lang`, or null when the slug is unknown. */
export function getNewsItem(slug, lang) {
  return newsItems(lang).find((item) => item.slug === slug) || null;
}

/** The day an item was posted, in Qatar time (UTC+3), as "YYYY-MM-DD". */
export function newsDay(item) {
  return new Date(new Date(item.date).getTime() + 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
}
