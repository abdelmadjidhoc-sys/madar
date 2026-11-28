/**
 * Coordination form (نموذج التنسيق للتغطية الإعلامية), server only.
 * Clients fill it in on the public page /coverage-form; each submission
 * creates a coverage and stores the answers in coverage_briefs.
 */
import { getPool } from "./db";

/** The organizer's answers for a coverage (without the logo bytes), or null. */
export async function getBrief(coverageId) {
  const { rows } = await getPool().query(
    `SELECT event_name, main_goal, youth_message, organizer_name, organizer_phone, key_figures,
            interviewees, collab, instagram, include_logo, logo_filename,
            (logo_data IS NOT NULL) AS has_logo, submitted_at, updated_at
     FROM coverage_briefs WHERE coverage_id = $1`,
    [coverageId]
  );
  const row = rows[0];
  if (!row) return null;
  return {
    eventName: row.event_name,
    mainGoal: row.main_goal,
    youthMessage: row.youth_message,
    organizerName: row.organizer_name,
    organizerPhone: row.organizer_phone,
    keyFigures: row.key_figures || "",
    interviewees: row.interviewees || "",
    collab: row.collab,
    instagram: row.instagram || "",
    includeLogo: row.include_logo,
    logoFilename: row.logo_filename || "",
    hasLogo: row.has_logo,
    submittedAt: row.submitted_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}
