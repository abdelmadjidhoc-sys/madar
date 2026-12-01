import ArticlesPage from "@/components/articles/ArticlesPage";
import { DocumentTitle } from "@/components/LanguageProvider";

export const metadata = {
  title: "مقالات | مدار",
  description: "مقالات مدار حول الشباب والفرص والتطوع والتعليم في دولة قطر.",
};

export default function Page() {
  return (
    <>
      <DocumentTitle titleKey="articlesPage.metaTitle" />
      <ArticlesPage />
    </>
  );
}
