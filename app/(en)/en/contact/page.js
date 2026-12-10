import FormPage from "@/components/FormPage";
import ContactForm from "@/components/ContactForm";
import { staticPageMetadata } from "@/lib/seo";

// English version of app/(site)/contact/page.js
export const metadata = staticPageMetadata("contact", "en");

export default function ContactPage() {
  return (
    <FormPage pageKey="sessionPage">
      <ContactForm />
    </FormPage>
  );
}
