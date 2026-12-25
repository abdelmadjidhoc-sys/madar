/**
 * Meetings (الاجتماعات): queries and input validation (server only).
 * Rows come back as plain objects with ISO date strings.
 *
 * Each meeting has its own list of invited people (`invitees`, table
 * meeting_invitees). Only they are emailed about it (lib/notifications.js).
 */
import { getPool } from "./db";
import { fromQatarInput } from "./coverageMeta";
import { cleanUrl } from "./coverages";
import { isAdminRole } from "./roles";

const SELECT = `
  SELECT t.id, t.title, t.starts_at, t.ends_at, t.location, t.meeting_url, t.agenda, m.full_name AS created_by_name,
         COALESCE(
           (SELECT json_agg(json_build_object('memberId', p.id, 'name', p.full_name, 'role', p.role) ORDER BY p.full_name)
            FROM meeting_invitees i JOIN members p ON p.id = i.member_id
            WHERE i.meeting_id = t.id),
           '[]'
         ) AS invitees
  FROM meetings t LEFT JOIN members m ON m.id = t.created_by`;

function shape(row) {
  return {
    id: row.id,
    title: row.title,
    startsAt: row.starts_at.toISOString(),
    endsAt: row.ends_at ? row.ends_at.toISOString() : null,
    location: row.location || "",
    meetingUrl: row.meeting_url || "",
    agenda: row.agenda || "",
    createdBy: row.created_by_name || "",
    invitees: row.invitees,
  };
}

/** مسؤول قسم and above see every meeting; a عضو only the ones they're invited to. */
export function canSeeMeeting(member, meeting) {
  return isAdminRole(member.role) || meeting.invitees.some((person) => person.memberId === member.id);
}

/** The meetings this member can see, newest first. */
export async function listMeetings(member) {
  const { rows } = await getPool().query(SELECT + " ORDER BY t.starts_at DESC");
  return rows.map(shape).filter((meeting) => canSeeMeeting(member, meeting));
}

/** One meeting (or null). `db` can be a pool or a client inside a transaction. */
export async function getMeeting(id, db = getPool()) {
  if (!Number.isInteger(id)) return null;
  const { rows } = await db.query(SELECT + " WHERE t.id = $1", [id]);
  return rows[0] ? shape(rows[0]) : null;
}

/** Active members who can be invited (عضو and above), highest role first. */
export async function listInvitableMembers() {
  const { rows } = await getPool().query(
    `SELECT id, full_name, role FROM members
     WHERE is_active = true AND role IN ('member', 'manager', 'ceo', 'admin')
     ORDER BY array_position(ARRAY['ceo', 'admin', 'manager', 'member'], role), full_name`
  );
  return rows.map((row) => ({ id: row.id, name: row.full_name, role: row.role }));
}

/** Whether every id belongs to an active member (عضو and above). */
export async function allInvitable(db, ids) {
  const { rows } = await db.query(
    "SELECT id FROM members WHERE id = ANY($1) AND is_active = true AND role IN ('member', 'manager', 'ceo', 'admin')",
    [ids]
  );
  return rows.length === ids.length;
}

/** Replaces the invited people of a meeting. */
export async function setInvitees(db, meetingId, ids) {
  await db.query("DELETE FROM meeting_invitees WHERE meeting_id = $1", [meetingId]);
  await db.query("INSERT INTO meeting_invitees (meeting_id, member_id) SELECT $1, unnest($2::int[])", [meetingId, ids]);
}

/** Without an end time, a meeting counts as upcoming for two hours after it starts. */
export function isPastMeeting(meeting) {
  const end = meeting.endsAt ? Date.parse(meeting.endsAt) : Date.parse(meeting.startsAt) + 2 * 60 * 60 * 1000;
  return end < Date.now();
}

/** { upcoming: soonest first, past: newest first } from the list above. */
export function splitMeetings(meetings) {
  return {
    upcoming: meetings.filter((m) => !isPastMeeting(m)).reverse(),
    past: meetings.filter(isPastMeeting),
  };
}

function text(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

/** Validates a create/edit body. Returns { error } (Arabic message) or { value }. */
export function parseMeetingInput(body) {
  const title = text(body?.title, 150);
  if (!title) return { error: "اكتب عنوان الاجتماع" };

  const startsAt = fromQatarInput(body.startsAt);
  if (!startsAt) return { error: "حدّد تاريخ الاجتماع ووقته" };

  let endsAt = null;
  if (body.endsAt) {
    endsAt = fromQatarInput(body.endsAt);
    if (!endsAt) return { error: "وقت نهاية الاجتماع غير صحيح" };
    if (endsAt <= startsAt) return { error: "وقت النهاية يجب أن يكون بعد وقت البداية" };
  }

  const meetingUrl = cleanUrl(body.meetingUrl || "");
  if (meetingUrl === null) return { error: "رابط الاجتماع غير صحيح. يجب أن يبدأ بـ https://" };

  const inviteeIds = [...new Set(Array.isArray(body.inviteeIds) ? body.inviteeIds : [])];
  if (inviteeIds.length === 0) return { error: "اختر المدعوين إلى الاجتماع" };
  if (!inviteeIds.every((id) => Number.isInteger(id) && id > 0 && id < 2 ** 31)) return { error: "قائمة المدعوين غير صحيحة" };

  return {
    value: {
      title,
      startsAt,
      endsAt,
      location: text(body.location, 200),
      meetingUrl,
      agenda: text(body.agenda, 3000),
      inviteeIds,
    },
  };
}
