import { LanguageProvider } from "@/components/LanguageProvider";
import SkipLink from "@/components/SkipLink";
import GoogleAnalytics from "@/components/GoogleAnalytics";
import AnalyticsEvents from "@/components/AnalyticsEvents";

/**
 * The <html> document of the public site, shared by its two root layouts:
 * Arabic (app/(site), right-to-left) and English (app/(en)/en, left-to-right).
 * The language comes from the URL, so the server renders each page in it.
 */
export default function SiteDocument({ lang, children }) {
  return (
    <html lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/*
          Body/UI face: IBM Plex Sans Arabic (confirmed) paired with IBM Plex Sans for Latin
          text, since both share the same metrics/x-height by design and read as one family.
          TODO(type): headline face is still undecided — see --font-display in app/styles.css
        */}
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@300;400;500;600;700&family=IBM+Plex+Sans:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      {/* suppressHydrationWarning: browser extensions (e.g. Grammarly) inject attributes into <body> */}
      <body suppressHydrationWarning>
        <LanguageProvider lang={lang}>
          <SkipLink />
          {children}
        </LanguageProvider>
        <GoogleAnalytics />
        <AnalyticsEvents />
      </body>
    </html>
  );
}
