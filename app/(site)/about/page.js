import AboutPage from "@/components/about/AboutPage";
import { staticPageMetadata } from "@/lib/seo";

export const metadata = staticPageMetadata("about", "ar");

export default function Page() {
  return <AboutPage />;
}
