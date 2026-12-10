import { notFound } from "next/navigation";
import ArticleView from "@/components/articles/ArticleView";
import JsonLd from "@/components/JsonLd";
import { ARTICLES, getArticle } from "@/lib/articles";
import { articleHasPage } from "@/lib/locale";
import { articleLd, articleMetadata } from "@/lib/seo";

const LANG = "ar";

// An article gets a page in a language only when it is written in it (the
// Arabic address also shows an English-only article, as before).
function findArticle(slug) {
  const article = getArticle(slug);
  return article && articleHasPage(article, LANG) ? article : null;
}

export function generateStaticParams() {
  return ARTICLES.filter((article) => articleHasPage(article, LANG)).map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const article = findArticle(slug);
  return article ? articleMetadata(article, LANG) : {};
}

export default async function Page({ params }) {
  const { slug } = await params;
  const article = findArticle(slug);
  if (!article) notFound();
  return (
    <>
      <JsonLd data={articleLd(article, LANG)} />
      <ArticleView article={article} />
    </>
  );
}
