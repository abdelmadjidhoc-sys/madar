import FormPage from "@/components/FormPage";
import ContactForm from "@/components/ContactForm";
import { staticPageMetadata } from "@/lib/seo";

export const metadata = staticPageMetadata("contact", "ar");

export default function ContactPage() {
  return (
    <FormPage pageKey="sessionPage">
      <ContactForm />
    </FormPage>
  );
}
