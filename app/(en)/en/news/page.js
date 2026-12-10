import NewsPage from "@/components/news/NewsPage";
import { staticPageMetadata } from "@/lib/seo";

// English version of app/(site)/news/page.js
export const metadata = staticPageMetadata("news", "en");

export default function Page() {
  return <NewsPage />;
}
