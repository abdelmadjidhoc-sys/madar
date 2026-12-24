import Link from "next/link";
import MeetingRow from "@/components/admin/MeetingRow";
import { listMeetings, splitMeetings } from "@/lib/meetings";
import { canManageMeetings } from "@/lib/roles";
import { requireMeetingsAccess } from "@/lib/session";

export const metadata = { title: "اجتماعات المسؤولين | مدار" };

export default async function MeetingsPage() {
  const member = await requireMeetingsAccess();
  const { upcoming, past } = splitMeetings(await listMeetings());

  return (
    <main className="admin-main team-main">
      <div className="team-section-head">
        <h1 className="team-title">اجتماعات المسؤولين</h1>
        {canManageMeetings(member.role) && (
          <Link className="team-btn" href="/adminmadar/meetings/new">
            + اجتماع جديد
          </Link>
        )}
      </div>

      <section className="team-section">
        <h2>القادمة</h2>
        {upcoming.length === 0 ? (
          <p className="team-empty">لا توجد اجتماعات قادمة.</p>
        ) : (
          <div className="coverage-list">
            {upcoming.map((meeting) => (
              <MeetingRow key={meeting.id} meeting={meeting} />
            ))}
          </div>
        )}
      </section>

      {past.length > 0 && (
        <section className="team-section">
          <h2>السابقة</h2>
          <div className="coverage-list">
            {past.map((meeting) => (
              <MeetingRow key={meeting.id} meeting={meeting} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
