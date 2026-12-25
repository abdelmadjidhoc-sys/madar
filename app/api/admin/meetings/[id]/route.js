/**
 * /api/admin/meetings/:id   (مؤسس and مدير النظام only)
 *   PATCH   edit; people added get the invitation, people removed are told they're no
 *           longer invited, the others are emailed only if the time, place or link changed
 *   DELETE  remove; the people invited are emailed
 * No emails about a meeting that has already taken place.
 */
import { authorize } from "@/lib/auth";
import { getPool } from "@/lib/db";
import { allInvitable, getMeeting, isPastMeeting, parseMeetingInput, setInvitees } from "@/lib/meetings";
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

  let before, after;
  const client = await getPool().connect();
  try {
    before = await getMeeting(id, client);
    if (!before) return fail("الاجتماع غير موجود", 404);
    if (!(await allInvitable(client, value.inviteeIds))) return fail("أحد المدعوين المختارين غير متاح");

    await client.query("BEGIN");
    await client.query(
      `UPDATE meetings SET title = $1, starts_at = $2, ends_at = $3, location = $4, meeting_url = $5,
              agenda = $6, updated_at = now() WHERE id = $7`,
      [value.title, value.startsAt, value.endsAt, value.location, value.meetingUrl, value.agenda, id]
    );
    await setInvitees(client, id, value.inviteeIds);
    after = await getMeeting(id, client);
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("update meeting failed", e);
    return fail("تعذّر حفظ الاجتماع. حاول مرة أخرى", 500);
  } finally {
    client.release();
  }

  // After the connection is released (the pool holds a single connection).
  const origin = siteOrigin(request);
  const isIn = (list) => (person) => list.some((other) => other.memberId === person.memberId);
  if (!isPastMeeting(after)) {
    const added = after.invitees.filter((person) => !isIn(before.invitees)(person));
    await notifyMeeting({ kind: "created", meeting: after, to: added, actor: member, origin });

    const moved = ["startsAt", "endsAt", "location", "meetingUrl"].some((key) => before[key] !== after[key]);
    if (moved) {
      const stayed = after.invitees.filter(isIn(before.invitees));
      await notifyMeeting({ kind: "changed", meeting: after, to: stayed, actor: member, origin });
    }
  }
  if (!isPastMeeting(before)) {
    const removed = before.invitees.filter((person) => !isIn(after.invitees)(person));
    await notifyMeeting({ kind: "removed", meeting: before, to: removed, actor: member, origin });
  }
  return Response.json({ ok: true, id });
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
      await notifyMeeting({ kind: "cancelled", meeting, to: meeting.invitees, actor: member, origin: siteOrigin(request) });
    }
    return Response.json({ ok: true });
  } catch (e) {
    console.error("delete meeting failed", e);
    return fail("تعذّر حذف الاجتماع. حاول مرة أخرى", 500);
  }
}
