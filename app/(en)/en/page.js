import HomePage from "@/components/home/HomePage";
import JsonLd from "@/components/JsonLd";
import { homeLd, staticPageMetadata } from "@/lib/seo";

export const metadata = staticPageMetadata("home", "en");

export default function Page() {
  return (
    <>
      <JsonLd data={homeLd()} />
      <HomePage />
    </>
  );
}
