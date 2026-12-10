import "../styles.css";
import SiteDocument from "@/components/SiteDocument";
import { siteLayoutMetadata } from "@/lib/seo";

// The Arabic site (the default language). The English one is app/(en)/en.
export const metadata = siteLayoutMetadata("ar");

export const viewport = {
  themeColor: "#0E5C68",
};

export default function SiteLayout({ children }) {
  return <SiteDocument lang="ar">{children}</SiteDocument>;
}
