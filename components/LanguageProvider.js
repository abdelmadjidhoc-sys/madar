"use client";

/**
 * Gives every component the page's language and its texts. The language
 * comes from the URL: Arabic pages live at the plain paths, English pages
 * under /en (see lib/locale.js), and each root layout passes its language
 * here. So the server renders the right language and search engines can read
 * both; switching language is a normal link to the other URL (SiteFooter).
 */
import { createContext, useCallback, useContext, useEffect } from "react";
import { MADAR_CONTENT } from "@/lib/content";
import { DEFAULT_LANG, localePath } from "@/lib/locale";

const LanguageContext = createContext(null);

/** Resolves a dot/array-index path like "activities.items.0.title" against an object. */
function getPath(obj, path) {
  return path.split(".").reduce(function (acc, key) {
    return acc && acc[key] !== undefined ? acc[key] : undefined;
  }, obj);
}

/** `lang` is "ar" or "en" (`forcedLang` is the older name, still used by the Arabic-only team backend). */
export function LanguageProvider({ children, lang: langProp, forcedLang }) {
  const lang = langProp || forcedLang || DEFAULT_LANG;

  const t = useCallback(
    (path) => {
      const value = getPath(MADAR_CONTENT[lang], path);
      if (typeof value === "string" && value.indexOf("{year}") > -1) {
        return value.replace("{year}", new Date().getFullYear());
      }
      return value;
    },
    [lang]
  );

  /** A site path in the page's language: link("/about") is "/en/about" on English pages. */
  const link = useCallback((path) => localePath(lang, path), [lang]);

  return <LanguageContext.Provider value={{ lang, t, link }}>{children}</LanguageContext.Provider>;
}

export function useLang() {
  return useContext(LanguageContext);
}

/**
 * Keeps document.title in sync with a content key. Renders nothing. Only the
 * team backend uses it; public pages get their title from the server
 * (lib/seo.js).
 * Next streams the metadata <title> in after hydration, which can overwrite
 * ours on a fresh load, so re-assert it whenever the title changes.
 */
export function DocumentTitle({ titleKey }) {
  const { t } = useLang();
  const title = t(titleKey);
  useEffect(() => {
    if (!title) return;
    document.title = title;
    const observer = new MutationObserver(() => {
      if (document.title !== title) document.title = title;
    });
    observer.observe(document.head, { subtree: true, childList: true, characterData: true });
    return () => observer.disconnect();
  }, [title]);
  return null;
}
