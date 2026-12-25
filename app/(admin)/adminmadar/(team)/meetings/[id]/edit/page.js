import { notFound } from "next/navigation";
import MeetingForm from "@/components/admin/MeetingForm";
import { getMeeting, listInvitableMembers } from "@/lib/meetings";
import { requireMeetingsManager } from "@/lib/session";

export const metadata = { title: "تعديل الاجتماع | مدار" };

export default async function EditMeetingPage({ params }) {
  await requireMeetingsManager();
  const meeting = await getMeeting(Number((await params).id));
  if (!meeting) notFound();

  return (
    <main className="admin-main team-main team-main--narrow">
      <h1 className="team-title">تعديل الاجتماع</h1>
      <MeetingForm people={await listInvitableMembers()} meeting={meeting} />
    </main>
  );
}
