import LinksPage from "@/components/LinksPage";
import { staticPageMetadata } from "@/lib/seo";

export const metadata = staticPageMetadata("links", "ar");

// A link-in-bio page: kept out of search results and out of the sitemap.
export default function Page() {
  return <LinksPage />;
}
