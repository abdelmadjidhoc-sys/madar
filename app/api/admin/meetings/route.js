/**
 * POST /api/admin/meetings — create a managers' meeting (مؤسس and مدير النظام only).
 * Everyone invited (مسؤول قسم and above) gets an email, except the creator.
 */
import { authorize } from "@/lib/auth";
import { getPool } from "@/lib/db";
import { getMeeting, parseMeetingInput } from "@/lib/meetings";
import { notifyMeeting } from "@/lib/notifications";
import { canManageMeetings } from "@/lib/roles";
import { siteOrigin } from "@/lib/siteOrigin";

const fail = (error, status = 400) => Response.json({ ok: false, error }, { status });

export async function POST(request) {
  const { member, denied } = await authorize(request, canManageMeetings);
  if (denied) return denied;

  const { value, error } = parseMeetingInput(await request.json().catch(() => ({})));
  if (error) return fail(error);

  try {
    const { rows } = await getPool().query(
      `INSERT INTO meetings (title, starts_at, ends_at, location, meeting_url, agenda, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [value.title, value.startsAt, value.endsAt, value.location, value.meetingUrl, value.agenda, member.id]
    );
    const meeting = await getMeeting(rows[0].id);
    await notifyMeeting({ kind: "created", meeting, actor: member, origin: siteOrigin(request) });
    return Response.json({ ok: true, id: rows[0].id });
  } catch (e) {
    console.error("create meeting failed", e);
    return fail("تعذّر حفظ الاجتماع. حاول مرة أخرى", 500);
  }
}
