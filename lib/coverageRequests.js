/**
 * Coverage requests (server only): what clients send through the public
 * coordination form (/coverage-form). A request is not a coverage; a manager
 * can create a coverage from it, and `coverageId` then points to that coverage.
 */
import { getPool } from "./db";

const COLUMNS = `r.id, r.event_name, r.organization, r.starts_at, r.location, r.main_goal, r.youth_message,
  r.organizer_name, r.organizer_phone, r.key_figures, r.interviewees, r.collab, r.instagram,
  r.include_logo, r.remarks, r.accepted_at, r.logo_filename, (r.logo_data IS NOT NULL) AS has_logo, r.coverage_id,
  c.title AS coverage_title, r.created_at`;

function shape(row) {
  return {
    id: row.id,
    eventName: row.event_name,
    organization: row.organization,
    startsAt: row.starts_at.toISOString(),
    location: row.location,
    mainGoal: row.main_goal,
    youthMessage: row.youth_message,
    organizerName: row.organizer_name,
    organizerPhone: row.organizer_phone,
    keyFigures: row.key_figures || "",
    interviewees: row.interviewees || "",
    collab: row.collab,
    instagram: row.instagram || "",
    includeLogo: row.include_logo,
    remarks: row.remarks || "",
    acceptedAt: row.accepted_at ? row.accepted_at.toISOString() : null,
    logoFilename: row.logo_filename || "",
    hasLogo: row.has_logo,
    coverageId: row.coverage_id,
    coverageTitle: row.coverage_title || "",
    createdAt: row.created_at.toISOString(),
  };
}

/** Every request, newest first. */
export async function listRequests() {
  const { rows } = await getPool().query(
    `SELECT ${COLUMNS} FROM coverage_requests r LEFT JOIN coverages c ON c.id = r.coverage_id
     ORDER BY r.created_at DESC`
  );
  return rows.map(shape);
}

/** One request (without the logo bytes), or null. */
export async function getRequest(id) {
  if (!Number.isInteger(id)) return null;
  const { rows } = await getPool().query(
    `SELECT ${COLUMNS} FROM coverage_requests r LEFT JOIN coverages c ON c.id = r.coverage_id WHERE r.id = $1`,
    [id]
  );
  return rows[0] ? shape(rows[0]) : null;
}

/** The request a coverage was created from, as { id, eventName }, or null. */
export async function getRequestForCoverage(coverageId) {
  const { rows } = await getPool().query(
    "SELECT id, event_name FROM coverage_requests WHERE coverage_id = $1 ORDER BY id LIMIT 1",
    [coverageId]
  );
  return rows[0] ? { id: rows[0].id, eventName: rows[0].event_name } : null;
}

/** Requests not yet turned into a coverage (for the dashboard and the nav). */
export async function countOpenRequests() {
  const { rows } = await getPool().query("SELECT count(*)::int AS n FROM coverage_requests WHERE coverage_id IS NULL");
  return rows[0].n;
}
