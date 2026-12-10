"use client";

import { useLang } from "./LanguageProvider";
import SiteHeader from "./SiteHeader";
import SiteFooter from "./SiteFooter";
import { ArrowIcon } from "./icons";

/**
 * Full-page message inside the normal site header and footer, used for a
 * missing page (app/(site)/not-found.js) and for a page that failed to
 * render (app/(site)/error.js, which passes `onRetry`).
 */
export default function NotFoundView({ code = "404", titleKey = "common.notFoundTitle", textKey = "common.notFoundText", onRetry }) {
  const { t, link } = useLang();

  return (
    <>
      <SiteHeader />

      <main id="main">
        <section className="not-found">
          <div className="container">
            {code && (
              <p className="not-found-code" aria-hidden="true">
                {code}
              </p>
            )}
            <h1>{t(titleKey)}</h1>
            <p className="not-found-text">{t(textKey)}</p>
            <div className="hero-actions">
              {onRetry && (
                <button type="button" className="btn btn--primary" onClick={onRetry}>
                  {t("common.retry")}
                </button>
              )}
              <a className={"btn " + (onRetry ? "btn--outline" : "btn--primary")} href={link("/")}>
                <span>{t("common.backHome")}</span>
                <ArrowIcon className="icon icon-arrow" />
              </a>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
