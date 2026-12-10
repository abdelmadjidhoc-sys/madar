import FormPage from "@/components/FormPage";
import JoinForm from "@/components/JoinForm";
import { staticPageMetadata } from "@/lib/seo";

// English version of app/(site)/join/page.js
export const metadata = staticPageMetadata("join", "en");

export default function JoinPage() {
  return (
    <FormPage pageKey="joinPage" introKeys={["intro", "intro2"]} standalone videoSrc="/assets/videos/hero-madar.mp4">
      <JoinForm />
    </FormPage>
  );
}
