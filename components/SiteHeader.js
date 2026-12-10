"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useLang } from "./LanguageProvider";
import { splitLocale } from "@/lib/locale";

const LINKS = [
  ["/", "nav.home"],
  ["/about", "nav.about"],
  ["/news", "nav.news"],
  ["/articles", "nav.articles"],
  ["/contact", "nav.contact"],
];

/**
 * Sticky header with nav and mobile menu (the language switch lives in the footer).
 * Nav links go to the site pages in the current language; the current one gets aria-current.
 * `onHome` makes the logo an in-page #top link instead of a link to /.
 */
export default function SiteHeader({ onHome = false }) {
  const { t, link } = useLang();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);

  // A logged-in member gets "Dashboard" instead of "Member login".
  useEffect(() => {
    fetch("/api/session", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setLoggedIn(Boolean(data && data.loggedIn)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const toggleShadow = () => setScrolled(window.scrollY > 8);
    toggleShadow();
    window.addEventListener("scroll", toggleShadow, { passive: true });
    return () => window.removeEventListener("scroll", toggleShadow);
  }, []);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // The page's path without the /en prefix, to compare with LINKS.
  const pathname = splitLocale(usePathname()).path;

  const navList = (onClick) => (
    <ul>
      {LINKS.map(([href, key]) => (
        <li key={href}>
          <a href={link(href)} aria-current={pathname === href || (href !== "/" && pathname.startsWith(href + "/")) ? "page" : undefined} onClick={onClick}>
            {t(key)}
          </a>
        </li>
      ))}
    </ul>
  );

  return (
    <header className={"site-header" + (scrolled ? " is-scrolled" : "")} id="siteHeader">
      <div className="container header-inner">
        <a className="logo logo--header" href={onHome ? "#top" : link("/")} aria-label="Madar / مدار">
          <img className="logo-img" src="/assets/images/logo-on-dark.svg" alt={t("brand.name")} />
        </a>

        <nav className="site-nav" aria-label="التصفح الرئيسي">
          {navList()}
        </nav>

        <div className="header-actions">
          <a className="login-link" href={loggedIn ? "/adminmadar" : "/adminmadar/login"}>
            {t(loggedIn ? "nav.dashboard" : "nav.login")}
          </a>
          <button
            className="nav-toggle"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="mobileNav"
            aria-label={t("nav.menuOpen")}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span className="nav-toggle-bar"></span>
            <span className="nav-toggle-bar"></span>
            <span className="nav-toggle-bar"></span>
          </button>
        </div>
      </div>

      <nav className={"mobile-nav" + (menuOpen ? " is-open" : "")} id="mobileNav" aria-label="التصفح للجوال">
        <div className="mobile-nav-inner">{navList(() => setMenuOpen(false))}</div>
      </nav>
    </header>
  );
}
