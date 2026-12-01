/**
 * Email notifications for the team backend (server only). Every function here
 * is safe to call after the action is saved: email failures are logged, never thrown.
 *
 *  notifySignup          new account → welcome email ("we're reviewing your account")
 *                        to the person, and a "new account waiting" email to مسؤول and above
 *  notifyRoleApproved    a زائر is promoted → "your account is active"
 *  notifyNewCoverage     a coverage is created → every active member (عضو and above),
 *                        except the creator and the people on its team (they get the next one)
 *  notifyNewAssignments  someone is put on a coverage as photographer or editor
 *
 * `origin` is the site address (see lib/siteOrigin.js), used for the links in the emails.
 */
import { getPool } from "./db";
import { emailLayout, escapeHtml, sendEmail, sendEmails } from "./email";
import { TYPE_LABELS, formatDateTime, formatDay } from "./coverageMeta";
import { ROLE_LABELS } from "./roles";

const ROLE_TEXT = {
  photographer: "التصوير",
  editor: "التصميم / المونتاج",
};

const SIGN_OFF = "فريق مدار";
const base = (origin) => origin.replace(/\/$/, "");

/* ───────────── New account ───────────── */

export async function notifySignup({ member, origin }) {
  try {
    const welcome = sendEmail({
      to: member.email,
      subject: "أهلًا بك في مدار، طلبك قيد المراجعة",
      ...welcomeEmail({ name: member.fullName }),
    });

    const { rows: admins } = await getPool().query(
      "SELECT email, full_name FROM members WHERE is_active = true AND role IN ('manager', 'ceo', 'admin') AND id <> $1",
      [member.id]
    );
    const link = base(origin) + "/adminmadar/members";
    const alert = sendEmails(
      admins.map((admin) => ({
        to: admin.email,
        subject: "حساب جديد بانتظار تحديد الصلاحية: " + member.fullName,
        ...newAccountEmail({ name: admin.full_name, member, link }),
      }))
    );
    await Promise.allSettled([welcome, alert]);
  } catch (e) {
    console.error("signup emails failed", e);
  }
}

function welcomeEmail({ name }) {
  const text = [
    "أهلًا " + name + "،",
    "",
    "شكرًا لتسجيلك في لوحة فريق مدار.",
    "نراجع الآن حسابك لتحديد دورك في الفريق، وسنرسل لك رسالة فور تفعيله.",
    "",
    SIGN_OFF,
  ].join("\n");

  const html = emailLayout({
    body: `
      <p style="margin:0 0 12px;font-size:16px">أهلًا ${escapeHtml(name)}،</p>
      <p style="margin:0 0 12px;font-size:16px;line-height:1.8">شكرًا لتسجيلك في لوحة فريق مدار.</p>
      <p style="margin:0;font-size:16px;line-height:1.8">
        نراجع الآن حسابك لتحديد <strong>دورك في الفريق</strong>، وسنرسل لك رسالة فور تفعيله.
      </p>
      <p style="margin:20px 0 0;color:#6b665e">${SIGN_OFF}</p>`,
  });
  return { html, text };
}

function newAccountEmail({ name, member, link }) {
  const text = [
    "أهلًا " + name + "،",
    "",
    "سجّل حساب جديد في لوحة الفريق وينتظر تحديد صلاحيته:",
    "الاسم: " + member.fullName,
    "البريد: " + member.email,
    "",
    "صفحة الأعضاء: " + link,
  ].join("\n");

  const html = emailLayout({
    body: `
      <p style="margin:0 0 12px;font-size:16px">أهلًا ${escapeHtml(name)}،</p>
      <p style="margin:0 0 16px;font-size:16px;line-height:1.7">سجّل حساب جديد في لوحة الفريق وينتظر تحديد صلاحيته:</p>
      ${detailsTable([
        ["الاسم", member.fullName],
        ["البريد", member.email],
      ])}`,
    button: { href: link, label: "مراجعة الأعضاء" },
    footer: "وصلتك هذه الرسالة لأنك مسؤول في لوحة فريق مدار.",
  });
  return { html, text };
}

/* ───────────── Account approved ───────────── */

export async function notifyRoleApproved({ memberId, role, origin }) {
  try {
    const { rows } = await getPool().query("SELECT full_name, email FROM members WHERE id = $1 AND is_active = true", [
      memberId,
    ]);
    if (!rows[0]) return;
    const { full_name: name, email } = rows[0];
    const link = base(origin) + "/adminmadar";
    const roleLabel = ROLE_LABELS[role] || role;

    const text = [
      "أهلًا " + name + "،",
      "",
      "تم تفعيل حسابك في لوحة فريق مدار بصلاحية: " + roleLabel + ".",
      "يمكنك الآن تسجيل الدخول ومتابعة التغطيات.",
      "",
      "لوحة الفريق: " + link,
      "",
      SIGN_OFF,
    ].join("\n");

    const html = emailLayout({
      body: `
        <p style="margin:0 0 12px;font-size:16px">أهلًا ${escapeHtml(name)}،</p>
        <p style="margin:0 0 12px;font-size:16px;line-height:1.8">
          تم تفعيل حسابك في لوحة فريق مدار بصلاحية
          <strong style="background:#fbe3c8;color:#6b3300;padding:2px 8px;border-radius:999px">${escapeHtml(roleLabel)}</strong>
        </p>
        <p style="margin:0;font-size:16px;line-height:1.8">يمكنك الآن تسجيل الدخول ومتابعة التغطيات.</p>`,
      button: { href: link, label: "الدخول إلى لوحة الفريق" },
    });

    await sendEmail({ to: email, subject: "تم تفعيل حسابك في مدار", html, text });
  } catch (e) {
    console.error("approval email failed", e);
  }
}

/* ───────────── New coverage (whole team) ───────────── */

export async function notifyNewCoverage({ coverage, actorId, origin }) {
  try {
    const skip = [actorId, ...coverage.team.map((p) => p.memberId)];
    const { rows } = await getPool().query(
      `SELECT email, full_name FROM members
       WHERE is_active = true AND role IN ('member', 'manager', 'ceo', 'admin') AND NOT (id = ANY($1))`,
      [skip]
    );
    if (rows.length === 0) return;

    const link = base(origin) + "/adminmadar/coverages/" + coverage.id;
    await sendEmails(
      rows.map((member) => ({
        to: member.email,
        subject: "تغطية جديدة: " + coverage.title,
        ...newCoverageEmail({ name: member.full_name, coverage, link }),
      }))
    );
  } catch (e) {
    console.error("new coverage emails failed", e);
  }
}

function newCoverageEmail({ name, coverage, link }) {
  const rows = coverageRows(coverage);
  const text = [
    "أهلًا " + name + "،",
    "",
    "أُضيفت تغطية جديدة: " + coverage.title,
    ...rows.map(([label, value]) => label + ": " + value),
    "",
    "تفاصيل التغطية: " + link,
    "",
    SIGN_OFF,
  ].join("\n");

  const html = emailLayout({
    body: `
      <p style="margin:0 0 12px;font-size:16px">أهلًا ${escapeHtml(name)}،</p>
      <p style="margin:0 0 8px;font-size:16px">أُضيفت تغطية جديدة:</p>
      <h2 style="margin:0 0 16px;font-size:20px;color:#0e5c68">${escapeHtml(coverage.title)}</h2>
      ${detailsTable(rows)}`,
    button: { href: link, label: "عرض تفاصيل التغطية" },
    footer: "وصلتك هذه الرسالة لأنك عضو في فريق مدار.",
  });
  return { html, text };
}

/* ───────────── Assignment ───────────── */

/**
 * Emails everyone on `coverage.team` who wasn't on `previousTeam` (same person and same job).
 * People who were already on it, and the person making the change, aren't emailed again.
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

  const link = base(origin) + "/adminmadar/coverages/" + coverage.id;
  await sendEmails(
    rows.map((member) => ({
      to: member.email,
      subject: "تم تعيينك في تغطية: " + coverage.title,
      ...assignmentEmail({ name: member.full_name, jobs: jobsByMember.get(member.id), coverage, link }),
    }))
  );
}

function assignmentEmail({ name, jobs, coverage, link }) {
  const jobText = jobs.map((kind) => ROLE_TEXT[kind]).join(" و");
  const rows = [
    ...coverageRows(coverage),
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
    SIGN_OFF,
  ]
    .filter((line, i, all) => line !== "" || all[i - 1] !== "")
    .join("\n");

  const html = emailLayout({
    body: `
      <p style="margin:0 0 12px;font-size:16px">أهلًا ${escapeHtml(name)}،</p>
      <p style="margin:0 0 16px;font-size:16px;line-height:1.7">
        تم تعيينك في <strong style="background:#fbe3c8;color:#6b3300;padding:2px 8px;border-radius:999px">${escapeHtml(jobText)}</strong>
        لتغطية:
      </p>
      <h2 style="margin:0 0 16px;font-size:20px;color:#0e5c68">${escapeHtml(coverage.title)}</h2>
      ${detailsTable(rows)}
      ${coverage.notes ? `<p style="margin:16px 0 0;line-height:1.7"><strong>ملاحظات:</strong> ${escapeHtml(coverage.notes)}</p>` : ""}`,
    button: { href: link, label: "عرض تفاصيل التغطية" },
    footer: "وصلتك هذه الرسالة لأنك عضو في فريق مدار.",
  });
  return { html, text };
}

/* ───────────── Shared pieces ───────────── */

function coverageRows(coverage) {
  return [
    ["الموعد", formatDateTime(coverage.startsAt) + " (بتوقيت قطر)"],
    coverage.location && ["المكان", coverage.location],
    coverage.organization && ["الجهة / الفعالية", coverage.organization],
    ["نوع التغطية", TYPE_LABELS[coverage.type]],
  ].filter(Boolean);
}

function detailsTable(rows) {
  return `<table role="presentation" style="width:100%;border-collapse:collapse;font-size:15px">
    ${rows
      .map(
        ([label, value]) =>
          `<tr><td style="padding:6px 0;color:#6b665e;width:40%;vertical-align:top">${escapeHtml(label)}</td><td style="padding:6px 0">${escapeHtml(value)}</td></tr>`
      )
      .join("")}
  </table>`;
}
