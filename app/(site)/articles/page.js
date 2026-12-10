import ArticlesPage from "@/components/articles/ArticlesPage";
import { staticPageMetadata } from "@/lib/seo";

export const metadata = staticPageMetadata("articles", "ar");

export default function Page() {
  return <ArticlesPage />;
}
