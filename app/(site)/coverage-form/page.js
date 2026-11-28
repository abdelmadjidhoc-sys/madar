import FormPage from "@/components/FormPage";
import CoverageBriefForm from "@/components/CoverageBriefForm";
import { DocumentTitle } from "@/components/LanguageProvider";

export const metadata = {
  title: "نموذج التنسيق للتغطية الإعلامية | مدار",
  description: "اطلب تغطية إعلامية لفعاليتك من منصة مدار.",
  robots: { index: false, follow: false },
};

/**
 * Public coordination form: shared by link with clients who want Madar to
 * cover their event. Each submission becomes a new coverage in /adminmadar.
 */
export default function CoverageFormPage() {
  return (
    <>
      <DocumentTitle titleKey="coverageFormPage.metaTitle" />
      <FormPage pageKey="coverageFormPage" standalone showLogo>
        <CoverageBriefForm />
      </FormPage>
    </>
  );
}
