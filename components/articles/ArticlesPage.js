"use client";

import RevealSection from "../RevealSection";
import SiteHeader from "../SiteHeader";
import SiteFooter from "../SiteFooter";
import PageHero from "../PageHero";
import { useLang } from "../LanguageProvider";
import { ARTICLES, articleVersion } from "@/lib/articles";
import { articlePath } from "@/lib/locale";

/** Latin digits in both languages, to match every other number on the site. */
export function formatDate(date, lang) {
  return new Date(date + "T00:00:00").toLocaleDateString(lang === "ar" ? "ar-QA-u-nu-latn" : "en-GB", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function ArticleCard({ article, Heading }) {
  const { lang } = useLang();
  const v = articleVersion(article, lang);
  return (
    <article className="article-card" lang={v.lang} dir={v.lang === "ar" ? "rtl" : "ltr"}>
      <a className="article-card-link" href={articlePath(article, lang)}>
        {article.cover && <img className="article-card-cover" src={article.cover} alt="" />}
        <div className="article-card-body">
          <time dateTime={article.date}>{formatDate(article.date, v.lang)}</time>
          <Heading>{v.title}</Heading>
          {v.excerpt && <p>{v.excerpt}</p>}
        </div>
      </a>
    </article>
  );
}

/**
 * The article cards, newest first. `limit` shows only the latest few (home
 * page); `headingLevel` is 3 when the grid sits under a section's own h2.
 */
export function ArticleGrid({ limit, headingLevel = 2 }) {
  const { t } = useLang();
  const articles = limit ? ARTICLES.slice(0, limit) : ARTICLES;
  if (!articles.length) return <p className="articles-empty">{t("articlesPage.empty")}</p>;
  const Heading = headingLevel === 3 ? "h3" : "h2";
  return (
    <div className="article-grid">
      {articles.map((article) => (
        <ArticleCard article={article} Heading={Heading} key={article.slug} />
      ))}
    </div>
  );
}

export default function ArticlesPage() {
  return (
    <>
      <SiteHeader />

      <main id="main">
        <PageHero pageKey="articlesPage" />

        <RevealSection className="articles" id="articles">
          <div className="container">
            <ArticleGrid />
          </div>
        </RevealSection>
      </main>

      <SiteFooter />
    </>
  );
}
