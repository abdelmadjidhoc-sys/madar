import Link from "next/link";
import { notFound } from "next/navigation";
import DeleteRequestButton from "@/components/admin/DeleteRequestButton";
import { formatDateTime } from "@/lib/coverageMeta";
import { canSeeMeeting, getMeeting } from "@/lib/meetings";
import { ROLE_LABELS, canManageMeetings } from "@/lib/roles";
import { requireMeetingsAccess } from "@/lib/session";

export const metadata = { title: "تفاصيل الاجتماع | مدار" };

export default async function MeetingDetailPage({ params }) {
  const member = await requireMeetingsAccess();
  const meeting = await getMeeting(Number((await params).id));
  if (!meeting || !canSeeMeeting(member, meeting)) notFound();
  const canManage = canManageMeetings(member.role);

  return (
    <main className="admin-main team-main team-main--narrow">
      <p>
        <Link className="team-link" href="/adminmadar/meetings">
          → كل الاجتماعات
        </Link>
      </p>

      <div className="team-section-head">
        <h1 className="team-title">{meeting.title}</h1>
        {canManage && (
          <Link className="team-btn team-btn--ghost" href={"/adminmadar/meetings/" + meeting.id + "/edit"}>
            تعديل
          </Link>
        )}
      </div>

      <section className="team-panel">
        <dl className="team-facts">
          <div>
            <dt>الموعد</dt>
            <dd>{formatDateTime(meeting.startsAt)}</dd>
          </div>
          {meeting.endsAt && (
            <div>
              <dt>النهاية</dt>
              <dd>{formatDateTime(meeting.endsAt)}</dd>
            </div>
          )}
          {meeting.location && (
            <div>
              <dt>المكان</dt>
              <dd>{meeting.location}</dd>
            </div>
          )}
          {meeting.meetingUrl && (
            <div>
              <dt>رابط الاجتماع</dt>
              <dd>
                <a className="team-link" href={meeting.meetingUrl} target="_blank" rel="noopener noreferrer" dir="ltr">
                  {meeting.meetingUrl}
                </a>
              </dd>
            </div>
          )}
          {meeting.createdBy && (
            <div>
              <dt>أنشأه</dt>
              <dd>{meeting.createdBy}</dd>
            </div>
          )}
        </dl>
      </section>

      <section className="team-panel">
        <h2>المدعوون ({meeting.invitees.length})</h2>
        <ul className="team-text">
          {meeting.invitees.map((person) => (
            <li key={person.memberId}>
              {person.name} ({ROLE_LABELS[person.role]})
            </li>
          ))}
        </ul>
      </section>

      {meeting.agenda && (
        <section className="team-panel">
          <h2>جدول الأعمال</h2>
          <p className="team-text">{meeting.agenda}</p>
        </section>
      )}

      {canManage && (
        <DeleteRequestButton
          endpoint={"/api/admin/meetings/" + meeting.id}
          backTo="/adminmadar/meetings"
          label="حذف الاجتماع"
          question="حذف هذا الاجتماع نهائيًا؟"
        />
      )}
    </main>
  );
}
