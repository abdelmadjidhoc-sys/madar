/**
 * Sends email through Resend's HTTP API (https://resend.com), no extra package.
 *
 * Settings (environment variables, in .env locally and in Vercel for production):
 *   RESEND_API_KEY  the API key from the Resend dashboard (secret)
 *   EMAIL_FROM      the sender, e.g. "مدار <no-reply@qatmadar.qa>". Until a domain is
 *                   verified in Resend, use "Madar <onboarding@resend.dev>": Resend then
 *                   only delivers to the email address of the Resend account itself.
 *
 *   EMAIL_REDIRECT_TO  optional, for local testing only: every email goes to this address
 *                   instead, with the real recipient in the subject. Ignored on the live
 *                   site (production builds), where emails always reach the real person.
 *
 * After each action, the system admin(s) (role 'admin') get one report listing who was
 * emailed and whether it went out (see "Report" below), not a copy of every email.
 *
 * Without both settings nothing is sent: the email is only logged ("dry run"),
 * so the backend keeps working before email is set up.
 * Sending never throws: a failed email must not break the action that triggered it.
 */

import { after } from "next/server";
import { getPool } from "./db";

/** In local test mode (EMAIL_REDIRECT_TO), sends to the tester and names the real recipient. */
function redirect(email) {
  const testTo = process.env.NODE_ENV === "production" ? "" : process.env.EMAIL_REDIRECT_TO;
  if (!testTo) return email;
  return { ...email, to: testTo, subject: "[TEST → " + email.to + "] " + email.subject };
}

/* ───────────── Report to the system admin ───────────── */

// What was sent but not reported yet: [{ to, subject, ok }]. Reported once the response
// is done, so an action that sends several kinds of email still gives a single report.
let unreported = [];

function record(emails, ok) {
  unreported.push(...emails.map(({ to, subject }) => ({ to: to.toLowerCase(), subject, ok })));
  try {
    after(sendReport);
  } catch (e) {
    unreported = []; // outside a request (a script): no report
  }
}

async function sendReport() {
  const entries = unreported;
  unreported = [];
  if (entries.length === 0) return;
  try {
    const { rows } = await getPool().query(
      "SELECT lower(email) AS email, full_name, role = 'admin' AND is_active AS is_admin FROM members WHERE lower(email) = ANY($1) OR role = 'admin'",
      [entries.map((entry) => entry.to)]
    );
    const admins = rows.filter((row) => row.is_admin);
    // Emails that only went to the admins themselves need no report.
    if (entries.every((entry) => admins.some((admin) => admin.email === entry.to))) return;

    const names = new Map(rows.map((row) => [row.email, row.full_name]));
    const bySubject = new Map();
    for (const entry of entries) bySubject.set(entry.subject, [...(bySubject.get(entry.subject) || []), entry]);
    const groups = [...bySubject].map(([subject, list]) => [
      subject,
      list.map(({ to, ok }) => (names.has(to) ? names.get(to) + " · " : "") + to + (ok ? "" : " (لم تُرسل)")),
    ]);

    const failed = entries.filter((entry) => !entry.ok).length;
    const title = "تقرير الإرسال: " + (entries.length - failed) + " من " + entries.length + " رسائل أُرسلت";
    const text = [title, ...groups.flatMap(([subject, people]) => ["", subject, ...people.map((person) => "- " + person)])].join("\n");
    const html = emailLayout({
      preheader: groups[0][0],
      body: emailParts.title(title) + groups.map(([subject, people]) => emailParts.list(subject, people)).join(""),
      footer: "وصلتك هذه الرسالة لأنك مدير النظام في لوحة فريق مدار.",
    });
    const subject = "تقرير الإرسال: " + groups[0][0] + (groups.length > 1 ? " (+" + (groups.length - 1) + ")" : "");
    for (const admin of admins) {
      if (!UNDELIVERABLE.test(admin.email)) await deliver(redirect({ to: admin.email, subject, html, text }));
    }
  } catch (e) {
    console.error("[email] report failed:", e.message);
  }
}

// Placeholder accounts (test data) use these domains; never try to deliver to them.
const UNDELIVERABLE = /@(example\.(com|org|net|test)|[^@]+\.test)$/i;

export async function sendEmail(email) {
  if (!email.to || UNDELIVERABLE.test(email.to)) return { skipped: "placeholder address" };
  const result = await deliver(redirect(email));
  if (!result.skipped) record([email], Boolean(result.sent));
  return result;
}

/** Sends one email, without reporting it. */
async function deliver({ to, subject, html, text }) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) {
    console.log("[email:dry-run] to=%s subject=%s", to, subject);
    return { skipped: "email not configured" };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject, html, text }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.error("[email] Resend refused (%s): %s", res.status, (await res.text()).slice(0, 300));
      return { error: res.status };
    }
    return { sent: true };
  } catch (e) {
    console.error("[email] send failed:", e.message);
    return { error: e.message };
  }
}

/**
 * Sends many emails at once ([{ to, subject, html, text }, ...]) through Resend's
 * batch endpoint, 100 per request. Use this for team-wide notifications: one
 * request per email would hit Resend's rate limit (a few requests per second).
 * Never throws, like sendEmail.
 */
export async function sendEmails(emails) {
  const real = emails.filter((e) => e.to && !UNDELIVERABLE.test(e.to));
  const deliverable = real.map(redirect);
  if (deliverable.length === 0) return { skipped: "no recipients" };

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) {
    for (const e of deliverable) console.log("[email:dry-run] to=%s subject=%s", e.to, e.subject);
    return { skipped: "email not configured" };
  }

  let failed = 0;
  for (let i = 0; i < deliverable.length; i += 100) {
    const chunk = deliverable.slice(i, i + 100);
    let ok = false;
    try {
      const res = await fetch("https://api.resend.com/emails/batch", {
        method: "POST",
        headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
        body: JSON.stringify(chunk.map(({ to, subject, html, text }) => ({ from, to: [to], subject, html, text }))),
        signal: AbortSignal.timeout(15000),
      });
      ok = res.ok;
      if (!res.ok) {
        failed += chunk.length;
        console.error("[email] Resend batch refused (%s): %s", res.status, (await res.text()).slice(0, 300));
      }
    } catch (e) {
      failed += chunk.length;
      console.error("[email] batch send failed:", e.message);
    }
    record(real.slice(i, i + 100), ok);
  }
  return failed ? { error: failed + " not sent" } : { sent: deliverable.length };
}

/* ───────────── Email design (same brand as the site, see app/styles.css) ───────────── */

const BRAND = {
  teal: "#0e5c68",
  tealDark: "#093f47",
  amber: "#e8873a",
  amberOnTeal: "#f5c08a",
  cream: "#faf7f2",
  ink: "#1c1a17",
  muted: "#6b665e",
  onTeal: "#f3efe7",
  onTealMuted: "#c9d6d6",
  line: "#ece6db",
};
const FONT = "'IBM Plex Sans Arabic','Segoe UI',Tahoma,Arial,sans-serif";

// The public site, where the email logo is served from. Not the request origin:
// email apps can't load images from localhost or preview deployments.
const PUBLIC_SITE = (process.env.SITE_URL || "https://www.qatmadar.qa").replace(/\/$/, "");
const LOGO_URL = PUBLIC_SITE + "/assets/images/email/madar-logo.png";

/**
 * The shared look of every Madar email: teal header with the logo, white card,
 * amber button, teal footer. Built with tables and inline styles so it holds up
 * in Gmail, Outlook and Apple Mail.
 *   body       ready HTML (use the helpers below; escape user text with escapeHtml)
 *   button     optional { href, label }
 *   preheader  optional line shown next to the subject in the inbox list
 *   footer     why the person got this email
 */
export function emailLayout({ body, button, preheader = "", footer = "وصلتك هذه الرسالة لأنك مسجّل في لوحة فريق مدار." }) {
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only">
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;600;700&display=swap" rel="stylesheet">
</head>
<body style="margin:0;padding:0;background:${BRAND.cream};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${BRAND.cream}" style="background:${BRAND.cream}">
<tr><td align="center" style="padding:32px 12px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" dir="rtl" style="max-width:560px;font-family:${FONT};direction:rtl;text-align:right">

    <tr><td bgcolor="${BRAND.tealDark}" style="background:${BRAND.tealDark};background-image:linear-gradient(135deg,${BRAND.teal},${BRAND.tealDark});border-radius:22px 22px 0 0;padding:28px 32px">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
        <td align="right" valign="middle"><img src="${LOGO_URL}" width="150" height="44" alt="مدار MADAR" style="display:block;border:0;width:150px;height:auto;color:${BRAND.onTeal};font-size:22px;font-weight:700"></td>
        <td align="left" valign="middle" style="font-size:13px;color:${BRAND.amberOnTeal};white-space:nowrap">لوحة الفريق</td>
      </tr></table>
    </td></tr>

    <tr><td height="4" bgcolor="${BRAND.amber}" style="background:${BRAND.amber};font-size:0;line-height:0">&nbsp;</td></tr>

    <tr><td bgcolor="#ffffff" style="background:#ffffff;padding:32px;font-size:16px;line-height:1.8;color:${BRAND.ink}">
      ${body}
      ${
        button
          ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:28px"><tr>
        <td bgcolor="${BRAND.amber}" style="background:${BRAND.amber};border-radius:999px">
          <a href="${escapeHtml(button.href)}" style="display:inline-block;padding:13px 28px;font-family:${FONT};font-size:15px;font-weight:700;color:${BRAND.ink};text-decoration:none;border-radius:999px">${escapeHtml(button.label)} &larr;</a>
        </td></tr></table>`
          : ""
      }
    </td></tr>

    <tr><td bgcolor="${BRAND.tealDark}" style="background:${BRAND.tealDark};border-radius:0 0 22px 22px;padding:22px 32px;font-size:12px;line-height:1.7;color:${BRAND.onTealMuted}">
      <div style="font-size:14px;font-weight:600;color:${BRAND.amberOnTeal};margin-bottom:6px">مدار .. حيث تدور الفرص</div>
      ${escapeHtml(footer)}<br>
      <a href="${PUBLIC_SITE}" style="color:${BRAND.onTeal};text-decoration:underline">${escapeHtml(PUBLIC_SITE.replace(/^https?:\/\//, ""))}</a>
    </td></tr>

  </table>
</td></tr>
</table>
</body>
</html>`;
}

/** Building blocks for email bodies, so every email uses the same type and colours. */
export const emailParts = {
  greeting: (name) => `<p style="margin:0 0 14px;font-size:17px;font-weight:600">أهلًا ${escapeHtml(name)}،</p>`,
  /** `html` is trusted markup; escape any user text inside it first. */
  paragraph: (html) => `<p style="margin:0 0 12px">${html}</p>`,
  title: (text) =>
    `<h1 style="margin:4px 0 20px;font-size:22px;line-height:1.5;font-weight:700;color:${BRAND.teal}">${escapeHtml(text)}</h1>`,
  badge: (text) =>
    `<span style="display:inline-block;background:#fcebd9;color:#8a4310;padding:1px 12px;border-radius:999px;font-weight:700">${escapeHtml(text)}</span>`,
  details: (rows) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid ${BRAND.line};font-size:15px">
    ${rows
      .map(
        ([label, value]) =>
          `<tr><td style="padding:10px 0;border-bottom:1px solid ${BRAND.line};color:${BRAND.muted};width:38%;vertical-align:top">${escapeHtml(label)}</td><td style="padding:10px 0;border-bottom:1px solid ${BRAND.line};font-weight:600">${escapeHtml(value)}</td></tr>`
      )
      .join("")}
  </table>`,
  note: (label, text) =>
    `<div style="margin-top:20px;padding:14px 18px;background:${BRAND.cream};border:1px solid ${BRAND.line};border-radius:10px;font-size:15px"><strong>${escapeHtml(label)}:</strong> ${escapeHtml(text).replace(/\r?\n/g, "<br>")}</div>`,
  list: (label, items) =>
    `<div style="margin-top:20px"><strong>${escapeHtml(label)}:</strong><ul style="margin:6px 0 0;padding:0 22px 0 0">${items
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join("")}</ul></div>`,
  signOff: () => `<p style="margin:24px 0 0;color:${BRAND.muted}">فريق مدار</p>`,
};

/** Escapes text for use inside the HTML of an email. */
export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
