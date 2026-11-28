/**
 * Email notifications for the team backend (server only).
 * Currently: "you've been assigned to a coverage", sent to each person newly
 * put on a coverage as photographer or as editor. People who were already on
 * it, and the person making the change, aren't emailed again.
 */
import { getPool } from "./db";
import { escapeHtml, sendEmail } from "./email";
import { TYPE_LABELS, formatDateTime, formatDay } from "./coverageMeta";

const ROLE_TEXT = {
  photographer: "التصوير",
  editor: "التصميم / المونتاج",
};

/**
 * Emails everyone on `coverage.team` who wasn't on `previousTeam` (same person and same job).
 * `origin` is the site address (e.g. https://madar-orcin.vercel.app) for the link in the email.
 */
export async function notifyNewAssignments({ coverage, previousTeam = [], actorId, origin }) {
  const before = new Set(previousTeam.map((p) => p.kind + ":" + p.memberId));
  const added = coverage.team.filter((p) => !before.has(p.kind + ":" + p.memberId) && p.memberId !== actorId);
  if (added.length === 0) return;

  // One email per person, even if they're both photographer and editor.
  const jobsByMember = new Map();
  for (const person of added) {
    if (!jobsByMember.has(person.memberId)) jobsByMember.set(person.memberId, []);
    jobsByMember.get(person.memberId).push(person.kind);
  }

  const { rows } = await getPool().query(
    "SELECT id, full_name, email FROM members WHERE id = ANY($1) AND is_active = true",
    [[...jobsByMember.keys()]]
  );

  const link = origin.replace(/\/$/, "") + "/adminmadar/coverages/" + coverage.id;
  await Promise.allSettled(
    rows.map((member) =>
      sendEmail({
        to: member.email,
        subject: "تم تعيينك في تغطية: " + coverage.title,
        ...assignmentEmail({ name: member.full_name, jobs: jobsByMember.get(member.id), coverage, link }),
      })
    )
  );
}

function assignmentEmail({ name, jobs, coverage, link }) {
  const jobText = jobs.map((kind) => ROLE_TEXT[kind]).join(" و");
  const rows = [
    ["الموعد", formatDateTime(coverage.startsAt) + " (بتوقيت قطر)"],
    coverage.location && ["المكان", coverage.location],
    coverage.organization && ["الجهة / الفعالية", coverage.organization],
    ["نوع التغطية", TYPE_LABELS[coverage.type]],
    jobs.includes("editor") && coverage.editDeadline && ["موعد تسليم المونتاج", formatDay(coverage.editDeadline)],
  ].filter(Boolean);

  const text = [
    "أهلًا " + name + "،",
    "",
    "تم تعيينك في " + jobText + " لتغطية: " + coverage.title,
    ...rows.map(([label, value]) => label + ": " + value),
    coverage.notes ? "ملاحظات: " + coverage.notes : "",
    "",
    "تفاصيل التغطية: " + link,
    "",
    "فريق مدار",
  ]
    .filter((line, i, all) => line !== "" || all[i - 1] !== "")
    .join("\n");

  const html = `<!doctype html>
<html lang="ar" dir="rtl">
<body style="margin:0;padding:24px;background:#faf7f2;font-family:Tahoma,Arial,sans-serif;color:#1c1a17;direction:rtl;text-align:right">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 20px rgba(14,92,104,.08)">
    <div style="background:#093f47;color:#faf7f2;padding:18px 24px;font-size:18px;font-weight:bold">مدار · لوحة الفريق</div>
    <div style="padding:24px">
      <p style="margin:0 0 12px;font-size:16px">أهلًا ${escapeHtml(name)}،</p>
      <p style="margin:0 0 16px;font-size:16px;line-height:1.7">
        تم تعيينك في <strong style="background:#fbe3c8;color:#6b3300;padding:2px 8px;border-radius:999px">${escapeHtml(jobText)}</strong>
        لتغطية:
      </p>
      <h2 style="margin:0 0 16px;font-size:20px;color:#0e5c68">${escapeHtml(coverage.title)}</h2>
      <table role="presentation" style="width:100%;border-collapse:collapse;font-size:15px">
        ${rows
          .map(
            ([label, value]) =>
              `<tr><td style="padding:6px 0;color:#6b665e;width:40%;vertical-align:top">${escapeHtml(label)}</td><td style="padding:6px 0">${escapeHtml(value)}</td></tr>`
          )
          .join("")}
      </table>
      ${coverage.notes ? `<p style="margin:16px 0 0;line-height:1.7"><strong>ملاحظات:</strong> ${escapeHtml(coverage.notes)}</p>` : ""}
      <p style="margin:24px 0 0">
        <a href="${escapeHtml(link)}" style="display:inline-block;background:#0e5c68;color:#faf7f2;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:bold">عرض تفاصيل التغطية</a>
      </p>
    </div>
    <div style="padding:14px 24px;background:#f3efe7;color:#6b665e;font-size:12px">وصلتك هذه الرسالة لأنك عضو في فريق مدار.</div>
  </div>
</body>
</html>`;

  return { html, text };
}
