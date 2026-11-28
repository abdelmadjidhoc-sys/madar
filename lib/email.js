/**
 * Sends email through Resend's HTTP API (https://resend.com), no extra package.
 *
 * Settings (environment variables, in .env locally and in Vercel for production):
 *   RESEND_API_KEY  the API key from the Resend dashboard (secret)
 *   EMAIL_FROM      the sender, e.g. "مدار <noreply@madar.qa>". Until a domain is
 *                   verified in Resend, use "Madar <onboarding@resend.dev>": Resend then
 *                   only delivers to the email address of the Resend account itself.
 *
 * Without both settings nothing is sent: the email is only logged ("dry run"),
 * so the backend keeps working before email is set up.
 * Sending never throws: a failed email must not break the action that triggered it.
 */

// Placeholder accounts (test data) use these domains; never try to deliver to them.
const UNDELIVERABLE = /@(example\.(com|org|net|test)|[^@]+\.test)$/i;

export async function sendEmail({ to, subject, html, text }) {
  if (!to || UNDELIVERABLE.test(to)) return { skipped: "placeholder address" };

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

/** Escapes text for use inside the HTML of an email. */
export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
