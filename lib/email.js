/**
 * Sends email through Resend's HTTP API (https://resend.com), no extra package.
 *
 * Settings (environment variables, in .env locally and in Vercel for production):
 *   RESEND_API_KEY  the API key from the Resend dashboard (secret)
 *   EMAIL_FROM      the sender, e.g. "مدار <no-reply@qatmadar.qa>". Until a domain is
 *                   verified in Resend, use "Madar <onboarding@resend.dev>": Resend then
 *                   only delivers to the email address of the Resend account itself.
 *
 *   EMAIL_REDIRECT_TO  optional, for testing: every email goes to this address instead,
 *                   with the real recipient in the subject. Never set it in production.
 *
 * Without both settings nothing is sent: the email is only logged ("dry run"),
 * so the backend keeps working before email is set up.
 * Sending never throws: a failed email must not break the action that triggered it.
 */

/** In test mode (EMAIL_REDIRECT_TO), sends to the tester and names the real recipient. */
function redirect(email) {
  const testTo = process.env.EMAIL_REDIRECT_TO;
  if (!testTo) return email;
  return { ...email, to: testTo, subject: "[TEST → " + email.to + "] " + email.subject };
}

// Placeholder accounts (test data) use these domains; never try to deliver to them.
const UNDELIVERABLE = /@(example\.(com|org|net|test)|[^@]+\.test)$/i;

export async function sendEmail(email) {
  if (!email.to || UNDELIVERABLE.test(email.to)) return { skipped: "placeholder address" };
  const { to, subject, html, text } = redirect(email);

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
  const deliverable = emails.filter((e) => e.to && !UNDELIVERABLE.test(e.to)).map(redirect);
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
    try {
      const res = await fetch("https://api.resend.com/emails/batch", {
        method: "POST",
        headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
        body: JSON.stringify(chunk.map(({ to, subject, html, text }) => ({ from, to: [to], subject, html, text }))),
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) {
        failed += chunk.length;
        console.error("[email] Resend batch refused (%s): %s", res.status, (await res.text()).slice(0, 300));
      }
    } catch (e) {
      failed += chunk.length;
      console.error("[email] batch send failed:", e.message);
    }
  }
  return failed ? { error: failed + " not sent" } : { sent: deliverable.length };
}

/**
 * The shared look of every Madar email: header bar, white card, footer line.
 * `body` is ready HTML (escape any user text with escapeHtml first).
 * `button` is optional: { href, label }.
 */
export function emailLayout({ body, button, footer = "وصلتك هذه الرسالة لأنك مسجّل في لوحة فريق مدار." }) {
  return `<!doctype html>
<html lang="ar" dir="rtl">
<body style="margin:0;padding:24px;background:#faf7f2;font-family:Tahoma,Arial,sans-serif;color:#1c1a17;direction:rtl;text-align:right">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 20px rgba(14,92,104,.08)">
    <div style="background:#093f47;color:#faf7f2;padding:18px 24px;font-size:18px;font-weight:bold">مدار · لوحة الفريق</div>
    <div style="padding:24px">
      ${body}
      ${
        button
          ? `<p style="margin:24px 0 0"><a href="${escapeHtml(button.href)}" style="display:inline-block;background:#0e5c68;color:#faf7f2;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:bold">${escapeHtml(button.label)}</a></p>`
          : ""
      }
    </div>
    <div style="padding:14px 24px;background:#f3efe7;color:#6b665e;font-size:12px">${escapeHtml(footer)}</div>
  </div>
</body>
</html>`;
}

/** Escapes text for use inside the HTML of an email. */
export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
