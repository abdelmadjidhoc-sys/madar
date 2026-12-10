import AboutPage from "@/components/about/AboutPage";
import { staticPageMetadata } from "@/lib/seo";

// English version of app/(site)/about/page.js
export const metadata = staticPageMetadata("about", "en");

export default function Page() {
  return <AboutPage />;
}
