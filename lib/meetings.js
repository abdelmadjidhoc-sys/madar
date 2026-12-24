/**
 * Meetings of the managers (اجتماعات المسؤولين): queries and input validation
 * (server only). Rows come back as plain objects with ISO date strings.
 */
import { getPool } from "./db";
import { fromQatarInput } from "./coverageMeta";
import { cleanUrl } from "./coverages";

const SELECT = `
  SELECT t.id, t.title, t.starts_at, t.ends_at, t.location, t.meeting_url, t.agenda, m.full_name AS created_by_name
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
  };
}

/** Every meeting, newest first. */
export async function listMeetings() {
  const { rows } = await getPool().query(SELECT + " ORDER BY t.starts_at DESC");
  return rows.map(shape);
}

export async function getMeeting(id) {
  if (!Number.isInteger(id)) return null;
  const { rows } = await getPool().query(SELECT + " WHERE t.id = $1", [id]);
  return rows[0] ? shape(rows[0]) : null;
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

  return {
    value: { title, startsAt, endsAt, location: text(body.location, 200), meetingUrl, agenda: text(body.agenda, 3000) },
  };
}
