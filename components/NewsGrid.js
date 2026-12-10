"use client";

import { useLang } from "./LanguageProvider";
import { newsItems } from "@/lib/news";

/** One card: a normal link to the item's own page (/news/<slug>). */
function NewsCard({ item, className = "news-card" }) {
  const { link } = useLang();
  return (
    <article className={className}>
      <a className="news-card-link" href={link("/news/" + item.slug)}>
        <img className="news-thumb" src={item.image} alt={item.title} />
        <div className="news-card-body">
          <h3>{item.title}</h3>
          <p>{item.excerpt}</p>
        </div>
      </a>
    </article>
  );
}

/**
 * News cards, newest first (data: lib/news.js). `limit` shows only the
 * newest N items. `featured` shows the newest one large at the start side
 * and the rest as a column of compact cards beside it.
 */
export default function NewsGrid({ limit, featured = false }) {
  const { lang } = useLang();
  const cards = newsItems(lang).slice(0, limit);

  if (featured) {
    const [first, ...rest] = cards;
    return (
      <div className="news-featured">
        <NewsCard item={first} className="news-card news-card--lead" />
        <div className="news-featured-list">
          {rest.map((item) => (
            <NewsCard item={item} className="news-card news-card--compact" key={item.slug} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="news-grid">
      {cards.map((item) => (
        <NewsCard item={item} key={item.slug} />
      ))}
    </div>
  );
}
