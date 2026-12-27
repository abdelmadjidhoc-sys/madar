/**
 * POST /api/admin/password/forgot  { email }
 * Emails a "set a new password" link to the member with that email (see
 * lib/passwordReset.js). The answer is the same whether the email is
 * registered or not, and the email goes out after the response, so nobody can
 * use this form to find out who has an account.
 */
import { after } from "next/server";
import { cleanEmail } from "@/lib/cleanEmail";
import { notifyPasswordReset } from "@/lib/notifications";
import { clientIp, tooManyAttempts } from "@/lib/rateLimit";
import { siteOrigin } from "@/lib/siteOrigin";

const HOUR = 60 * 60 * 1000;

export async function POST(request) {
  if (tooManyAttempts("forgot:" + clientIp(request), 5)) {
    return Response.json({ ok: false, error: "tooMany" }, { status: 429 });
  }

  const body = await request.json().catch(() => ({}));
  const email = cleanEmail(body.email).toLowerCase();
  if (!email || email.length > 200 || !email.includes("@")) {
    return Response.json({ ok: false, error: "invalid" }, { status: 400 });
  }

  // At most 3 emails an hour to one address, so the form can't flood someone's inbox.
  if (!tooManyAttempts("forgot-email:" + email, 3, HOUR)) {
    const origin = siteOrigin(request);
    after(() => notifyPasswordReset({ email, origin }));
  }
  return Response.json({ ok: true });
}
