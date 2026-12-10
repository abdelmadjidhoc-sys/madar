import "../../styles.css";
import SiteDocument from "@/components/SiteDocument";
import { siteLayoutMetadata } from "@/lib/seo";

// The English site: the same pages as app/(site), under /en, rendered
// left-to-right. A root layout of its own so <html lang="en" dir="ltr"> comes
// from the server.
export const metadata = siteLayoutMetadata("en");

export const viewport = {
  themeColor: "#0E5C68",
};

export default function EnglishLayout({ children }) {
  return <SiteDocument lang="en">{children}</SiteDocument>;
}
