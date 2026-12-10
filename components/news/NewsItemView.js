"use client";

import SiteHeader from "../SiteHeader";
import SiteFooter from "../SiteFooter";
import { useLang } from "../LanguageProvider";
import { getNewsItem, newsDay } from "@/lib/news";
import { formatDate } from "../articles/ArticlesPage";

/**
 * One news item on its own page (/news/<slug>): title, date, cover, the
 * text and a link to the original Instagram post. Uses the article page's
 * layout and styles.
 */
export default function NewsItemView({ slug }) {
  const { lang, t, link } = useLang();
  const item = getNewsItem(slug, lang);
  const day = newsDay(item);

  return (
    <>
      <SiteHeader />

      <main id="main">
        <header className="page-hero article-hero" id="top">
          <div className="container">
            <a className="article-back" href={link("/news")}>
              {t("newsPage.back")}
            </a>
            <h1>{item.title}</h1>
            <p className="article-meta">
              <time dateTime={day}>{formatDate(day, lang)}</time>
            </p>
          </div>
        </header>

        <article className="article">
          <div className="container article-inner">
            <div className="article-body">
              <figure className="is-portrait">
                <img src={item.image} alt={item.title} />
              </figure>
              <p>{item.excerpt}</p>
              <p>
                <a href={item.url} target="_blank" rel="noopener">
                  {t("newsPage.original")}
                </a>
              </p>
            </div>
          </div>
        </article>
      </main>

      <SiteFooter />
    </>
  );
}
