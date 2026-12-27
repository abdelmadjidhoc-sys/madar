/**
 * Email notifications for the team backend (server only). Every function here
 * is safe to call after the action is saved: email failures are logged, never thrown.
 *
 *  notifySignup          new account → welcome email ("we're reviewing your account")
 *                        to the person, and a "new account waiting" email to مسؤول قسم and above
 *  notifyRoleApproved    a زائر is promoted → "your account is active"
 *  notifyNewCoverage     a coverage is created → every active member (عضو and above),
 *                        except the creator and the people on its team (they get the next one)
 *  notifyNewAssignments  someone is put on a coverage as photographer or editor
 *  notifyCoverageRequest the public coordination form is sent → مسؤول قسم, مؤسس and مدير النظام
 *  notifyReviewers       join application or contact message → مسؤول قسم, مؤسس and مدير النظام
 *  notifyPasswordReset   "forgot my password" on the login page → a link to set a new one
 *  notifyMeeting         a meeting is created, moved or cancelled, or its list of people changes → the people invited to it
 *  notifyAdmin           any other change (forms, members, coverages, deletions, accounts)
 *                        → the مدير النظام account(s) only, never about their own actions
 *
 * `origin` is the site address (see lib/siteOrigin.js), used for the links in the emails.
 */
import { getPool } from "./db";
import { emailLayout, emailParts as ui, escapeHtml, sendEmail, sendEmails } from "./email";
import { TYPE_LABELS, formatClock, formatDateTime, formatDay, formatDayAndDate } from "./coverageMeta";
import { ROLE_LABELS } from "./roles";
import { createResetToken } from "./passwordReset";

const ROLE_TEXT = {
  photographer: "التصوير",
  editor: "التصميم / المونتاج",
};

const SIGN_OFF = "فريق مدار";
const base = (origin) => origin.replace(/\/$/, "");

/* ───────────── New account ───────────── */

// Admins who don't want the "new account waiting" email have members.signup_alerts = false.

export async function notifySignup({ member, origin }) {
  try {
    const welcome = sendEmail({
      to: member.email,
      subject: "أهلًا بك في مدار، طلبك قيد المراجعة",
      ...welcomeEmail({ name: member.fullName }),
    });

    const { rows: admins } = await getPool().query(
      `SELECT email, full_name FROM members
       WHERE is_active = true AND role IN ('manager', 'ceo', 'admin') AND id <> $1
         AND signup_alerts = true`,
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
    preheader: "نراجع حسابك الآن، وسنرسل لك رسالة فور تفعيله.",
    body:
      ui.greeting(name) +
      ui.title("شكرًا لتسجيلك في لوحة فريق مدار") +
      ui.paragraph("نراجع الآن حسابك لتحديد <strong>دورك في الفريق</strong>، وسنرسل لك رسالة فور تفعيله.") +
      ui.signOff(),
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
    preheader: member.fullName + " سجّل في لوحة الفريق وينتظر تحديد صلاحيته.",
    body:
      ui.greeting(name) +
      ui.title("حساب جديد بانتظار تحديد الصلاحية") +
      ui.details([
        ["الاسم", member.fullName],
        ["البريد", member.email],
      ]),
    button: { href: link, label: "مراجعة الأعضاء" },
    footer: "وصلتك هذه الرسالة لأنك من إدارة لوحة فريق مدار.",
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

    await sendEmail({ to: email, subject: "تم تفعيل حسابك في مدار", ...approvedEmail({ name, roleLabel, link }) });
  } catch (e) {
    console.error("approval email failed", e);
  }
}

function approvedEmail({ name, roleLabel, link }) {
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
    preheader: "يمكنك الآن تسجيل الدخول ومتابعة التغطيات.",
    body:
      ui.greeting(name) +
      ui.title("تم تفعيل حسابك") +
      ui.paragraph("صلاحيتك في لوحة فريق مدار: " + ui.badge(roleLabel)) +
      ui.paragraph("يمكنك الآن تسجيل الدخول ومتابعة التغطيات."),
    button: { href: link, label: "الدخول إلى لوحة الفريق" },
  });
  return { html, text };
}

/* ───────────── Password set by the system admin ───────────── */

/**
 * Tells a member that the system admin set a new password on their account.
 * The password itself is never put in an email.
 */
export async function notifyPasswordChanged({ memberId, origin }) {
  try {
    const { rows } = await getPool().query("SELECT full_name, email FROM members WHERE id = $1", [memberId]);
    if (!rows[0]) return;
    const { full_name: name, email } = rows[0];
    const link = base(origin) + "/adminmadar/login";

    const text = [
      "أهلًا " + name + "،",
      "",
      "قام مدير النظام بتعيين كلمة مرور جديدة لحسابك في لوحة فريق مدار.",
      "ستصلك كلمة المرور الجديدة من الإدارة مباشرة، ولن تُرسل بالبريد.",
      "إذا لم تطلب هذا التغيير، تواصل مع إدارة مدار.",
      "",
      "تسجيل الدخول: " + link,
      "",
      SIGN_OFF,
    ].join("\n");

    const html = emailLayout({
      preheader: "تم تعيين كلمة مرور جديدة لحسابك.",
      body:
        ui.greeting(name) +
        ui.title("تم تغيير كلمة المرور") +
        ui.paragraph("قام مدير النظام بتعيين كلمة مرور جديدة لحسابك في لوحة فريق مدار.") +
        ui.paragraph("ستصلك كلمة المرور الجديدة من الإدارة مباشرة، ولن تُرسل بالبريد.") +
        ui.paragraph("إذا لم تطلب هذا التغيير، تواصل مع إدارة مدار."),
      button: { href: link, label: "تسجيل الدخول" },
    });

    await sendEmail({ to: email, subject: "تم تغيير كلمة المرور لحسابك في مدار", html, text });
  } catch (e) {
    console.error("password changed email failed", e);
  }
}

/**
 * "Forgot my password": emails the active member with this email a link to set
 * a new password (valid for an hour, works once). Does nothing when no active
 * member has that email.
 */
export async function notifyPasswordReset({ email, origin }) {
  try {
    const { rows } = await getPool().query(
      "SELECT id, full_name, email, password_hash FROM members WHERE email = $1 AND is_active = true",
      [email]
    );
    const member = rows[0];
    if (!member) return;
    const link = base(origin) + "/adminmadar/reset?token=" + encodeURIComponent(createResetToken(member));
    const validity = "الرابط صالح لمدة ساعة واحدة ويُستخدم مرة واحدة فقط.";
    const ignore = "إذا لم تطلب ذلك، تجاهل هذه الرسالة وستبقى كلمة المرور كما هي.";

    const text = [
      "أهلًا " + member.full_name + "،",
      "",
      "وصلنا طلب لتعيين كلمة مرور جديدة لحسابك في لوحة فريق مدار.",
      "افتح الرابط التالي واختر كلمة مرور جديدة:",
      link,
      "",
      validity,
      ignore,
      "",
      SIGN_OFF,
    ].join("\n");

    const html = emailLayout({
      preheader: "رابط لتعيين كلمة مرور جديدة، صالح لمدة ساعة.",
      body:
        ui.greeting(member.full_name) +
        ui.title("تعيين كلمة مرور جديدة") +
        ui.paragraph("وصلنا طلب لتعيين كلمة مرور جديدة لحسابك في لوحة فريق مدار. اضغط الزر واختر كلمة مرور جديدة.") +
        ui.paragraph(validity) +
        ui.paragraph(ignore),
      button: { href: link, label: "اختيار كلمة مرور جديدة" },
    });

    await sendEmail({ to: member.email, subject: "رابط تعيين كلمة مرور جديدة لحسابك في مدار", html, text });
  } catch (e) {
    console.error("password reset email failed", e);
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
    preheader: "تغطية جديدة: " + coverage.title,
    body: ui.greeting(name) + ui.paragraph("أُضيفت تغطية جديدة:") + ui.title(coverage.title) + ui.details(rows),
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
    preheader: "تم تعيينك في " + jobText + ": " + coverage.title,
    body:
      ui.greeting(name) +
      ui.paragraph("تم تعيينك في " + ui.badge(jobText) + " لتغطية:") +
      ui.title(coverage.title) +
      ui.details(rows) +
      (coverage.notes ? ui.note("ملاحظات", coverage.notes) : ""),
    button: { href: link, label: "عرض تفاصيل التغطية" },
    footer: "وصلتك هذه الرسالة لأنك عضو في فريق مدار.",
  });
  return { html, text };
}

/* ───────────── New coverage request (public form) ───────────── */

/** Emails everyone who reviews coverage requests (مسؤول قسم and above). */
export async function notifyCoverageRequest({ request, origin }) {
  try {
    const { rows } = await getPool().query(
      "SELECT email, full_name FROM members WHERE is_active = true AND role IN ('manager', 'ceo', 'admin')"
    );
    if (rows.length === 0) return;
    const link = base(origin) + "/adminmadar/coverage-requests/" + request.id;
    await sendEmails(
      rows.map((member) => ({
        to: member.email,
        subject: "طلب تغطية جديد: " + request.eventName,
        ...coverageRequestEmail({ name: member.full_name, request, link }),
      }))
    );
  } catch (e) {
    console.error("coverage request emails failed", e);
  }
}

function coverageRequestEmail({ name, request, link }) {
  const rows = [
    ["الجهة", request.organization],
    ["الموعد", formatDateTime(request.startsAt) + " (بتوقيت قطر)"],
    ["المكان", request.location],
    ["المنسق", request.organizerName + " · " + request.organizerPhone],
  ];
  const text = [
    "أهلًا " + name + "،",
    "",
    "وصل طلب تغطية جديد من نموذج التنسيق: " + request.eventName,
    ...rows.map(([label, value]) => label + ": " + value),
    "",
    "مراجعة الطلب: " + link,
    "",
    SIGN_OFF,
  ].join("\n");

  const html = emailLayout({
    preheader: "طلب تغطية جديد: " + request.eventName,
    body: ui.greeting(name) + ui.paragraph("وصل طلب تغطية جديد من نموذج التنسيق:") + ui.title(request.eventName) + ui.details(rows),
    button: { href: link, label: "مراجعة الطلب" },
    footer: "وصلتك هذه الرسالة لأنك من إدارة لوحة فريق مدار.",
  });
  return { html, text };
}

/* ───────────── System admin activity ───────────── */

/**
 * Tells the system admin(s) (role 'admin') about one event, so they hear about
 * everything that happens on the site. Not sent to the admin who made the change.
 *   subject  email subject
 *   title    heading in the email
 *   rows     [[label, value], ...]: plain text, escaped by ui.details (empty values dropped)
 *   path     dashboard page for the button, e.g. "/adminmadar/members"
 *   actorId  the member who made the change (null for public forms)
 *   skipIds  more admins to leave out (e.g. they just got the assignment email)
 */
export function notifyAdmin(notice) {
  return sendNotice(["admin"], "وصلتك هذه الرسالة لأنك مدير النظام في لوحة فريق مدار.", notice);
}

/**
 * Same email as notifyAdmin, to everyone who reviews join applications and contact
 * messages (مسؤول قسم, مؤسس and مدير النظام; see canSeeRequests in lib/roles.js).
 */
export function notifyReviewers(notice) {
  return sendNotice(["manager", "ceo", "admin"], "وصلتك هذه الرسالة لأنك من إدارة لوحة فريق مدار.", notice);
}

async function sendNotice(roles, footer, { subject, title, rows = [], path = "/adminmadar", actorId = null, skipIds = [], origin }) {
  try {
    const skip = [actorId, ...skipIds].filter((id) => Number.isInteger(id));
    const { rows: admins } = await getPool().query(
      "SELECT email, full_name FROM members WHERE is_active = true AND role = ANY($1) AND NOT (id = ANY($2))",
      [roles, skip]
    );
    if (admins.length === 0) return;

    const details = rows.filter(([, value]) => value !== null && value !== undefined && value !== "").map(([l, v]) => [l, String(v)]);
    const link = base(origin) + path;
    await sendEmails(
      admins.map((admin) => ({
        to: admin.email,
        subject,
        ...adminNoticeEmail({ name: admin.full_name, title, rows: details, link, footer }),
      }))
    );
  } catch (e) {
    console.error("admin notice failed", e);
  }
}

function adminNoticeEmail({ name, title, rows, link, footer = "وصلتك هذه الرسالة لأنك مدير النظام في لوحة فريق مدار." }) {
  const text = ["أهلًا " + name + "،", "", title, ...rows.map(([label, value]) => label + ": " + value), "", link].join("\n");
  const html = emailLayout({
    preheader: title,
    body: ui.greeting(name) + ui.title(title) + (rows.length ? ui.details(rows) : ""),
    button: { href: link, label: "فتح لوحة الفريق" },
    footer,
  });
  return { html, text };
}

/* ───────────── Meetings ───────────── */

/**
 * Emails `to` (people from meeting.invitees) about a meeting. Unlike the other
 * notices, the person making the change is emailed too if they're on the list.
 *   kind  "created" (the invitation), "changed", "cancelled", or "removed" (no longer invited)
 */
export async function notifyMeeting({ kind, meeting, to, actor, origin }) {
  if (to.length === 0) return;
  try {
    const { rows } = await getPool().query(
      "SELECT email, full_name FROM members WHERE is_active = true AND id = ANY($1)",
      [to.map((person) => person.memberId)]
    );
    const link = base(origin) + "/adminmadar/meetings/" + meeting.id;
    await sendEmails(
      rows.map((member) => ({
        to: member.email,
        ...(kind === "created"
          ? meetingInviteEmail({ name: member.full_name, meeting, link })
          : meetingUpdateEmail({ kind, name: member.full_name, meeting, actorName: actor.full_name, link })),
      }))
    );
  } catch (e) {
    console.error("meeting emails failed", e);
  }
}

const MEETING_FOOTER = "وصلتك هذه الرسالة لأنك من المدعوين إلى هذا الاجتماع.";

/** "يوم السبت الموافق 26/12/2026، من الساعة 5:00 مساءً وحتى الساعة 6:00 مساءً" */
function meetingWhen({ startsAt, endsAt }) {
  const start = formatDayAndDate(startsAt);
  if (!endsAt) return "يوم " + start + "، الساعة " + formatClock(startsAt);
  const end = formatDayAndDate(endsAt);
  return (
    "يوم " + start + "، من الساعة " + formatClock(startsAt) +
    " وحتى " + (end === start ? "" : "يوم " + end + "، ") + "الساعة " + formatClock(endsAt)
  );
}

/** The formal invitation letter. */
function meetingInviteEmail({ name, meeting, link }) {
  const intro = "نود دعوتكم لحضور:";
  const when = "وذلك " + meetingWhen(meeting) + " (بتوقيت قطر).";
  const closing = "نأمل من الجميع الالتزام بالحضور في الموعد المحدد.";
  const thanks = "شاكرين لكم حسن تعاونكم واهتمامكم.";
  const people = meeting.invitees.map((person) => person.name + " (" + ROLE_LABELS[person.role] + ")");
  const rows = [
    ["المكان", meeting.location],
    ["رابط الاجتماع", meeting.meetingUrl],
  ].filter(([, value]) => value);

  const text = [
    "أهلًا " + name + "،",
    "",
    "تحية طيبة وبعد،",
    "",
    intro + " " + meeting.title,
    when,
    ...rows.map(([label, value]) => label + ": " + value),
    "",
    "بحضور كلٍ من:",
    ...people.map((person) => "- " + person),
    ...(meeting.agenda ? ["", "جدول الأعمال:", meeting.agenda] : []),
    "",
    closing,
    thanks,
    "",
    "تفاصيل الاجتماع: " + link,
    "",
    SIGN_OFF,
  ].join("\n");

  const html = emailLayout({
    preheader: when,
    body:
      ui.greeting(name) +
      ui.paragraph("تحية طيبة وبعد،") +
      ui.paragraph(intro) +
      ui.title(meeting.title) +
      ui.paragraph("<strong>" + escapeHtml(when) + "</strong>") +
      (rows.length ? ui.details(rows) : "") +
      ui.list("بحضور كلٍ من", people) +
      (meeting.agenda ? ui.note("جدول الأعمال", meeting.agenda) : "") +
      `<div style="height:20px"></div>` +
      ui.paragraph(closing) +
      ui.paragraph(thanks) +
      ui.signOff(),
    button: { href: link, label: "عرض تفاصيل الاجتماع" },
    footer: MEETING_FOOTER,
  });
  return { subject: "دعوة لحضور: " + meeting.title, html, text };
}

const MEETING_UPDATE_TEXT = {
  changed: { title: "تغيّر موعد الاجتماع أو مكانه", footer: MEETING_FOOTER },
  cancelled: { title: "أُلغي الاجتماع", footer: "وصلتك هذه الرسالة لأنك كنت من المدعوين إلى هذا الاجتماع." },
  removed: { title: "لم يعد حضورك مطلوبًا في الاجتماع", footer: "وصلتك هذه الرسالة لأنك كنت من المدعوين إلى هذا الاجتماع." },
};

function meetingUpdateEmail({ kind, name, meeting, actorName, link }) {
  const { title, footer } = MEETING_UPDATE_TEXT[kind];
  const changed = kind === "changed"; // the only kind where the reader still attends
  const rows = [
    ["الاجتماع", meeting.title],
    ["الموعد", meetingWhen(meeting) + " (بتوقيت قطر)"],
    ["المكان", changed && meeting.location],
    ["رابط الاجتماع", changed && meeting.meetingUrl],
    ["بواسطة", actorName],
  ].filter(([, value]) => value);

  const text = [
    "أهلًا " + name + "،",
    "",
    title,
    ...rows.map(([label, value]) => label + ": " + value),
    ...(changed ? ["", "تفاصيل الاجتماع: " + link] : []),
    "",
    SIGN_OFF,
  ].join("\n");

  const html = emailLayout({
    preheader: title + ": " + meeting.title,
    body: ui.greeting(name) + ui.title(title) + ui.details(rows),
    button: changed ? { href: link, label: "عرض تفاصيل الاجتماع" } : undefined,
    footer,
  });
  return { subject: title + ": " + meeting.title, html, text };
}

/** Arabic labels for the join form's departments. */
export const DEPARTMENT_LABELS = {
  media_coverage: "قسم التغطيات الإعلامية",
  opportunities: "قسم رصد ونشر الفرص",
  pr_partnerships: "قسم العلاقات العامة والشراكات",
  events: "قسم تنظيم وإدارة الفعاليات",
};

/* ───────────── Shared pieces ───────────── */

function coverageRows(coverage) {
  return [
    ["الموعد", formatDateTime(coverage.startsAt) + " (بتوقيت قطر)"],
    coverage.location && ["المكان", coverage.location],
    coverage.organization && ["الجهة / الفعالية", coverage.organization],
    ["نوع التغطية", TYPE_LABELS[coverage.type]],
  ].filter(Boolean);
}

/** The email builders, for previews (scripts) only. */
export const templates = {
  welcomeEmail,
  newAccountEmail,
  approvedEmail,
  newCoverageEmail,
  assignmentEmail,
  coverageRequestEmail,
  adminNoticeEmail,
  meetingInviteEmail,
  meetingUpdateEmail,
};
