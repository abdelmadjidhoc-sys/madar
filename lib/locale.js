/**
 * The two language versions of the public site and their addresses.
 * Arabic lives at the plain paths (/about); English at the same paths under
 * /en (/en/about). Safe to import from client components, and holds no
 * content itself (the language switch, which needs the article and news
 * lists, is in lib/counterpart.js).
 */
export const DEFAULT_LANG = "ar";

/** Pages that exist in both languages (without the /en prefix). */
export const STATIC_PATHS = ["/", "/about", "/news", "/articles", "/contact", "/join", "/links", "/coverage-form"];

/** A site path in `lang`: localePath("en", "/about") is "/en/about". Keeps any #hash. */
export function localePath(lang, path) {
  if (lang !== "en") return path;
  if (path === "/") return "/en";
  if (path.startsWith("/#")) return "/en" + path.slice(1);
  return "/en" + path;
}

/** Splits a browser path into its language and the path without the /en prefix. */
export function splitLocale(pathname) {
  if (pathname === "/en" || pathname === "/en/") return { lang: "en", path: "/" };
  if (pathname.startsWith("/en/")) return { lang: "en", path: pathname.slice(3).replace(/\/$/, "") || "/" };
  return { lang: "ar", path: pathname.replace(/(.)\/$/, "$1") };
}

/** True when the article has its own page in `lang` (Arabic pages always exist). */
export function articleHasPage(article, lang) {
  return lang === "ar" || Boolean(article.en);
}

/** The address of an article for a reader in `lang`: its page in that language when there is one. */
export function articlePath(article, lang) {
  return localePath(articleHasPage(article, lang) ? lang : "ar", "/articles/" + article.slug);
}
