import FormPage from "@/components/FormPage";
import JoinForm from "@/components/JoinForm";
import { staticPageMetadata } from "@/lib/seo";

export const metadata = staticPageMetadata("join", "ar");

export default function JoinPage() {
  return (
    <FormPage pageKey="joinPage" introKeys={["intro", "intro2"]} standalone videoSrc="/assets/videos/hero-madar.mp4">
      <JoinForm />
    </FormPage>
  );
}
