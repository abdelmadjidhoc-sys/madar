"use client";

import SiteHeader from "../SiteHeader";
import SiteFooter from "../SiteFooter";
import { useLang } from "../LanguageProvider";
import { articleVersion } from "@/lib/articles";
import { formatDate } from "./ArticlesPage";

/** Text with **bold** runs. */
function Rich({ text }) {
  return String(text)
    .split(/(\*\*[^*]+\*\*)/)
    .map((part, i) =>
      part.startsWith("**") && part.endsWith("**") ? <strong key={i}>{part.slice(2, -2)}</strong> : part
    );
}

function Block({ block }) {
  if (typeof block === "string")
    return (
      <p>
        <Rich text={block} />
      </p>
    );
  if (block.h) return <h2>{block.h}</h2>;
  if (block.quote)
    return (
      <blockquote>
        <p>{block.quote}</p>
        {block.by && <cite>{block.by}</cite>}
      </blockquote>
    );
  if (block.list)
    return (
      <ul>
        {block.list.map((item, i) => (
          <li key={i}>
            <Rich text={item} />
          </li>
        ))}
      </ul>
    );
  if (block.table)
    return (
      <div className="article-table">
        <table>
          {block.table.head && (
            <thead>
              <tr>
                {block.table.head.map((cell, i) => (
                  <th key={i} scope="col">
                    {cell}
                  </th>
                ))}
              </tr>
            </thead>
          )}
          <tbody>
            {block.table.rows.map((row, r) => (
              <tr key={r}>
                {row.map((cell, i) => (
                  <td key={i}>
                    <Rich text={cell} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  if (block.img)
    return (
      <figure className={block.portrait ? "is-portrait" : undefined}>
        <img src={block.img} alt={block.alt || ""} />
        {block.caption && <figcaption>{block.caption}</figcaption>}
      </figure>
    );
  return null;
}

export default function ArticleView({ article }) {
  const { lang, t, link } = useLang();
  const v = articleVersion(article, lang);
  const author = article.author && (article.author[v.lang] || article.author.ar || article.author.en);

  return (
    <>
      <SiteHeader />

      <main id="main" lang={v.lang} dir={v.lang === "ar" ? "rtl" : "ltr"}>
        <header className="page-hero article-hero" id="top">
          <div className="container">
            <a className="article-back" href={link("/articles")}>
              {t("articlesPage.back")}
            </a>
            {v.kicker && <p className="page-hero-eyebrow">{v.kicker}</p>}
            <h1>{v.title}</h1>
            <p className="article-meta">
              <time dateTime={article.date}>{formatDate(article.date, v.lang)}</time>
              {author && <span>{author}</span>}
            </p>
          </div>
        </header>

        <article className="article">
          <div className="container article-inner">
            {article.cover && <img className="article-cover" src={article.cover} alt={v.coverAlt || ""} />}
            <div className="article-body">
              {v.body.map((block, i) => (
                <Block block={block} key={i} />
              ))}
            </div>
          </div>
        </article>
      </main>

      <SiteFooter />
    </>
  );
}
