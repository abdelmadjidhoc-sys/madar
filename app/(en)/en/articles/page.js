import ArticlesPage from "@/components/articles/ArticlesPage";
import { staticPageMetadata } from "@/lib/seo";

// English version of app/(site)/articles/page.js
export const metadata = staticPageMetadata("articles", "en");

export default function Page() {
  return <ArticlesPage />;
}
