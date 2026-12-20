/**
 * Team contribution counts (server only).
 *
 * The base numbers come from the media committee report (Oct-Dec 2026) and are
 * listed here by hand, so people appear even without an account. Coverages
 * finished after the report's last date are added on top for people who have
 * an account (memberId). To add someone, add a line to REPORT.
 */
import { getPool } from "./db";

const REPORT_END = "2026-12-17"; // coverages starting on/after this day count as new
const DONE_STATUSES = ["covered", "editing", "review", "published"];

const REPORT = [
  { name: "مي الخالدي", memberId: 25, count: 3 },
  { name: "عبدالله الهيدوس", memberId: 33, count: 3 },
  { name: "عبدالرحمن الملا", memberId: 35, count: 3 },
  { name: "مسعود المنصوري", memberId: null, count: 2 },
];

export async function listContributions() {
  const { rows } = await getPool().query(
    `SELECT a.member_id AS id, count(DISTINCT c.id)::int AS n
     FROM coverage_assignments a
     JOIN coverages c ON c.id = a.coverage_id
     JOIN members m ON m.id = a.member_id AND m.is_active = true
     WHERE c.status = ANY($1) AND c.starts_at >= $2
     GROUP BY a.member_id`,
    [DONE_STATUSES, REPORT_END]
  );
  const fresh = new Map(rows.map((r) => [r.id, r.n]));
  const known = new Set(REPORT.map((p) => p.memberId).filter(Boolean));

  const people = REPORT.map((p) => ({
    key: p.name,
    memberId: p.memberId,
    name: p.name,
    total: p.count + (fresh.get(p.memberId) || 0),
  }));
  // Members with new coverages who are not in the report yet.
  for (const [id, n] of fresh) {
    if (known.has(id)) continue;
    const { rows: m } = await getPool().query("SELECT full_name FROM members WHERE id = $1", [id]);
    if (m[0]) people.push({ key: "m" + id, memberId: id, name: m[0].full_name, total: n });
  }
  return people.sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, "ar"));
}
