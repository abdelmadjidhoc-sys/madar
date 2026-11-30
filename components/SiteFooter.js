"use client";

import { useLang } from "./LanguageProvider";
import SocialList from "./SocialList";

/** `onHome` keeps the logo as an in-page #top link. */
export default function SiteFooter({ onHome = false }) {
  const { lang, setLang, t } = useLang();

  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <a className="logo logo--footer" href={onHome ? "#top" : "/"} aria-label="Madar / مدار">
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
        <button className="footer-lang" type="button" onClick={() => setLang(lang === "ar" ? "en" : "ar")}>
          {t("nav.langToggle")}
        </button>
      </div>
    </footer>
  );
}
