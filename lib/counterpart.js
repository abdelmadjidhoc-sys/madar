import { ARTICLES } from "@/lib/articles";
import { NEWS } from "@/lib/news";
import { STATIC_PATHS, articleHasPage, localePath, splitLocale } from "@/lib/locale";

/**
 * The same page in the other language, for the language switch. A page with
 * no counterpart (an article written in one language only, a missing page)
 * goes to the closest thing: the article list, or the home page.
 */
export function counterpartPath(pathname) {
  const { lang, path } = splitLocale(pathname);
  const other = lang === "ar" ? "en" : "ar";
  if (STATIC_PATHS.includes(path)) return localePath(other, path);

  const [, section, slug, extra] = path.split("/");
  if (!extra && section === "news" && NEWS.some((item) => item.slug === slug)) return localePath(other, path);
  if (!extra && section === "articles") {
    const article = ARTICLES.find((a) => a.slug === slug);
    if (article) return articleHasPage(article, other) ? localePath(other, path) : localePath(other, "/articles");
  }
  return localePath(other, "/");
}
