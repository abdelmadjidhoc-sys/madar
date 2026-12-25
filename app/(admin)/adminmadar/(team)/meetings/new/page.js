import MeetingForm from "@/components/admin/MeetingForm";
import { listInvitableMembers } from "@/lib/meetings";
import { requireMeetingsManager } from "@/lib/session";

export const metadata = { title: "اجتماع جديد | مدار" };

export default async function NewMeetingPage() {
  await requireMeetingsManager();
  return (
    <main className="admin-main team-main team-main--narrow">
      <h1 className="team-title">اجتماع جديد</h1>
      <MeetingForm people={await listInvitableMembers()} />
    </main>
  );
}
