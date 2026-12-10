"use client";

import { usePathname } from "next/navigation";
import { useLang } from "./LanguageProvider";
import { counterpartPath } from "@/lib/counterpart";
import SocialList from "./SocialList";

/**
 * `onHome` keeps the logo as an in-page #top link.
 * The language switch is a real link to the same page in the other language
 * (/about and /en/about), so search engines can follow it.
 */
export default function SiteFooter({ onHome = false }) {
  const { lang, t, link } = useLang();
  const pathname = usePathname();
  const otherLang = lang === "ar" ? "en" : "ar";

  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <a className="logo logo--footer" href={onHome ? "#top" : link("/")} aria-label="Madar / مدار">
          <img className="logo-img" src="/assets/images/logo-on-dark.svg" alt={t("brand.name")} />
        </a>

        <SocialList className="social-list--footer" />

        <div className="footer-fine-print">
          <p className="footer-disclaimer">{t("footer.disclaimer")}</p>
          <h3 className="footer-ip-heading">{t("footer.ipHeading")}</h3>
          <p className="footer-ip-text">{t("footer.ipText")}</p>
          <p className="footer-copyright">{t("footer.copyright")}</p>
        </div>
      </div>

      <div className="container footer-credit">
        <p>
          {t("footer.credit")}{" "}
          <a href="https://designsnock.com" target="_blank" rel="noopener noreferrer" dir="ltr">
            Design&apos;s Nock
          </a>
        </p>
        <a className="footer-lang" href={counterpartPath(pathname)} hrefLang={otherLang} lang={otherLang}>
          {t("nav.langToggle")}
        </a>
      </div>
    </footer>
  );
}
