import FormPage from "@/components/FormPage";
import CoverageBriefForm from "@/components/CoverageBriefForm";
import { staticPageMetadata } from "@/lib/seo";

// English version of app/(site)/coverage-form/page.js
export const metadata = staticPageMetadata("coverageForm", "en");

/**
 * Public coordination form: shared by link with clients who want Madar to
 * cover their event. Each submission becomes a new coverage in /adminmadar.
 */
export default function CoverageFormPage() {
  return (
    <FormPage pageKey="coverageFormPage" standalone showLogo>
      <CoverageBriefForm />
    </FormPage>
  );
}
