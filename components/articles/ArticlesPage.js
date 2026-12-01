"use client";

import RevealSection from "../RevealSection";
import SiteHeader from "../SiteHeader";
import SiteFooter from "../SiteFooter";
import PageHero from "../PageHero";
import { useLang } from "../LanguageProvider";
import { ARTICLES, articleVersion } from "@/lib/articles";

/** Latin digits in both languages, to match every other number on the site. */
export function formatDate(date, lang) {
  return new Date(date + "T00:00:00").toLocaleDateString(lang === "ar" ? "ar-QA-u-nu-latn" : "en-GB", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function ArticleCard({ article }) {
  const { lang } = useLang();
  const v = articleVersion(article, lang);
  return (
    <article className="article-card" lang={v.lang} dir={v.lang === "ar" ? "rtl" : "ltr"}>
      <a className="article-card-link" href={"/articles/" + article.slug}>
        {article.cover && <img className="article-card-cover" src={article.cover} alt="" />}
        <div className="article-card-body">
          <time dateTime={article.date}>{formatDate(article.date, v.lang)}</time>
          <h2>{v.title}</h2>
          {v.excerpt && <p>{v.excerpt}</p>}
        </div>
      </a>
    </article>
  );
}

export default function ArticlesPage() {
  const { t } = useLang();
  return (
    <>
      <SiteHeader />

      <main id="main">
        <PageHero pageKey="articlesPage" />

        <RevealSection className="articles" id="articles">
          <div className="container">
            {ARTICLES.length ? (
              <div className="article-grid">
                {ARTICLES.map((article) => (
                  <ArticleCard article={article} key={article.slug} />
                ))}
              </div>
            ) : (
              <p className="articles-empty">{t("articlesPage.empty")}</p>
            )}
          </div>
        </RevealSection>
      </main>

      <SiteFooter />
    </>
  );
}
