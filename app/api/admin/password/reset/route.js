/**
 * POST /api/admin/password/reset  { token, password }
 * Sets a new password using the token from a "forgot my password" email
 * (lib/passwordReset.js) and logs the member in. The link works once: the
 * update only goes through while the password is still the one the token was
 * made for.
 */
import { cookies } from "next/headers";
import { getPool } from "@/lib/db";
import { SESSION_COOKIE, createSessionToken, sessionCookieOptions } from "@/lib/auth";
import { hashPassword } from "@/lib/password";
import { memberForResetToken } from "@/lib/passwordReset";
import { clientIp, resetAttempts, tooManyAttempts } from "@/lib/rateLimit";

const fail = (error, status = 400) => Response.json({ ok: false, error }, { status });

export async function POST(request) {
  if (tooManyAttempts("reset:" + clientIp(request))) return fail("tooMany", 429);

  const body = await request.json().catch(() => ({}));
  const password = typeof body.password === "string" ? body.password : "";
  if (password.length < 8 || password.length > 200) return fail("password");

  let updated;
  try {
    const member = await memberForResetToken(body.token);
    if (!member) return fail("expired");
    const result = await getPool().query(
      `UPDATE members SET password_hash = $1, last_login_at = now()
       WHERE id = $2 AND password_hash = $3 AND is_active = true
       RETURNING id`,
      [hashPassword(password), member.id, member.password_hash]
    );
    updated = result.rows[0];
  } catch (e) {
    console.error("password reset failed", e);
    return fail("server", 500);
  }
  if (!updated) return fail("expired");

  resetAttempts("login:" + clientIp(request));
  const store = await cookies();
  store.set(SESSION_COOKIE, createSessionToken(updated.id), sessionCookieOptions());
  return Response.json({ ok: true });
}
