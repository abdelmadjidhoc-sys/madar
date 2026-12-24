import MeetingForm from "@/components/admin/MeetingForm";
import { requireMeetingsManager } from "@/lib/session";

export const metadata = { title: "اجتماع جديد | مدار" };

export default async function NewMeetingPage() {
  await requireMeetingsManager();
  return (
    <main className="admin-main team-main team-main--narrow">
      <h1 className="team-title">اجتماع جديد للمسؤولين</h1>
      <p className="team-text request-prefill-note">
        عند الحفظ تصل دعوة بالبريد إلى جميع المسؤولين (مسؤولي الأقسام والمؤسسين ومدير النظام).
      </p>
      <MeetingForm />
    </main>
  );
}
