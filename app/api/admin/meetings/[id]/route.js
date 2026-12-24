/**
 * /api/admin/meetings/:id   (مؤسس and مدير النظام only)
 *   PATCH   edit; the managers are emailed only if the time, place or link changed
 *   DELETE  remove; the managers are emailed if the meeting hadn't taken place yet
 */
import { authorize } from "@/lib/auth";
import { getPool } from "@/lib/db";
import { getMeeting, isPastMeeting, parseMeetingInput } from "@/lib/meetings";
import { notifyMeeting } from "@/lib/notifications";
import { canManageMeetings } from "@/lib/roles";
import { siteOrigin } from "@/lib/siteOrigin";

const fail = (error, status = 400) => Response.json({ ok: false, error }, { status });

export async function PATCH(request, { params }) {
  const { member, denied } = await authorize(request, canManageMeetings);
  if (denied) return denied;

  const id = Number((await params).id);
  const { value, error } = parseMeetingInput(await request.json().catch(() => ({})));
  if (error) return fail(error);

  try {
    const before = await getMeeting(id);
    if (!before) return fail("الاجتماع غير موجود", 404);
    await getPool().query(
      `UPDATE meetings SET title = $1, starts_at = $2, ends_at = $3, location = $4, meeting_url = $5,
              agenda = $6, updated_at = now() WHERE id = $7`,
      [value.title, value.startsAt, value.endsAt, value.location, value.meetingUrl, value.agenda, id]
    );
    const after = await getMeeting(id);
    const moved = after && ["startsAt", "endsAt", "location", "meetingUrl"].some((key) => before[key] !== after[key]);
    if (moved && !isPastMeeting(after)) {
      await notifyMeeting({ kind: "changed", meeting: after, actor: member, origin: siteOrigin(request) });
    }
    return Response.json({ ok: true, id });
  } catch (e) {
    console.error("update meeting failed", e);
    return fail("تعذّر حفظ الاجتماع. حاول مرة أخرى", 500);
  }
}

export async function DELETE(request, { params }) {
  const { member, denied } = await authorize(request, canManageMeetings);
  if (denied) return denied;

  const id = Number((await params).id);
  try {
    const meeting = await getMeeting(id);
    if (!meeting) return fail("الاجتماع غير موجود", 404);
    await getPool().query("DELETE FROM meetings WHERE id = $1", [id]);
    if (!isPastMeeting(meeting)) {
      await notifyMeeting({ kind: "cancelled", meeting, actor: member, origin: siteOrigin(request) });
    }
    return Response.json({ ok: true });
  } catch (e) {
    console.error("delete meeting failed", e);
    return fail("تعذّر حذف الاجتماع. حاول مرة أخرى", 500);
  }
}
