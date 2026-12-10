import NewsPage from "@/components/news/NewsPage";
import { staticPageMetadata } from "@/lib/seo";

export const metadata = staticPageMetadata("news", "ar");

export default function Page() {
  return <NewsPage />;
}
