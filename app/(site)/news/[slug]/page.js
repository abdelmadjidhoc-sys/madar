import { notFound } from "next/navigation";
import NewsItemView from "@/components/news/NewsItemView";
import JsonLd from "@/components/JsonLd";
import { NEWS, getNewsItem } from "@/lib/news";
import { newsLd, newsMetadata } from "@/lib/seo";

const LANG = "ar";

export function generateStaticParams() {
  return NEWS.map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const item = getNewsItem(slug, LANG);
  return item ? newsMetadata(item, LANG) : {};
}

export default async function Page({ params }) {
  const { slug } = await params;
  const item = getNewsItem(slug, LANG);
  if (!item) notFound();
  return (
    <>
      <JsonLd data={newsLd(item, LANG)} />
      <NewsItemView slug={slug} />
    </>
  );
}
