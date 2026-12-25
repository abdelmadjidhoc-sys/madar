/**
 * POST /api/admin/meetings — create a meeting (مؤسس and مدير النظام only).
 * The people chosen in `inviteeIds`, and only they, get an invitation by email.
 */
import { authorize } from "@/lib/auth";
import { getPool } from "@/lib/db";
import { allInvitable, getMeeting, parseMeetingInput, setInvitees } from "@/lib/meetings";
import { notifyMeeting } from "@/lib/notifications";
import { canManageMeetings } from "@/lib/roles";
import { siteOrigin } from "@/lib/siteOrigin";

const fail = (error, status = 400) => Response.json({ ok: false, error }, { status });

export async function POST(request) {
  const { member, denied } = await authorize(request, canManageMeetings);
  if (denied) return denied;

  const { value, error } = parseMeetingInput(await request.json().catch(() => ({})));
  if (error) return fail(error);

  let meeting;
  const client = await getPool().connect();
  try {
    if (!(await allInvitable(client, value.inviteeIds))) return fail("أحد المدعوين المختارين غير متاح");

    await client.query("BEGIN");
    const { rows } = await client.query(
      `INSERT INTO meetings (title, starts_at, ends_at, location, meeting_url, agenda, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [value.title, value.startsAt, value.endsAt, value.location, value.meetingUrl, value.agenda, member.id]
    );
    await setInvitees(client, rows[0].id, value.inviteeIds);
    meeting = await getMeeting(rows[0].id, client);
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("create meeting failed", e);
    return fail("تعذّر حفظ الاجتماع. حاول مرة أخرى", 500);
  } finally {
    client.release();
  }

  // After the connection is released (the pool holds a single connection).
  await notifyMeeting({ kind: "created", meeting, to: meeting.invitees, actor: member, origin: siteOrigin(request) });
  return Response.json({ ok: true, id: meeting.id });
}
