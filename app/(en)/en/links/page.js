import LinksPage from "@/components/LinksPage";
import { staticPageMetadata } from "@/lib/seo";

// English version of app/(site)/links/page.js
export const metadata = staticPageMetadata("links", "en");

// A link-in-bio page: kept out of search results and out of the sitemap.
export default function Page() {
  return <LinksPage />;
}
