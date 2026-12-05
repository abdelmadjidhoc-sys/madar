import { notFound } from "next/navigation";
import ArticleView from "@/components/articles/ArticleView";
import { ARTICLES, getArticle } from "@/lib/articles";

export function generateStaticParams() {
  return ARTICLES.map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article) return {};
  const v = article.ar || article.en;
  return {
    title: v.metaTitle || v.title + " | مدار",
    description: v.metaDescription || v.excerpt,
    keywords: v.keywords,
    openGraph: { title: v.title, description: v.metaDescription || v.excerpt, images: article.cover ? [article.cover] : undefined },
  };
}

export default async function Page({ params }) {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article) notFound();
  return <ArticleView article={article} />;
}
