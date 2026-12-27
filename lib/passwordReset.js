/**
 * "Forgot my password" links for the team backend.
 *
 * The link in the email carries a token: the member id and an expiry, signed
 * with HMAC-SHA256 using ADMIN_SESSION_SECRET *and the member's current
 * password hash*. So nothing is stored in the database, and the link stops
 * working by itself as soon as the password changes (it can be used once),
 * after an hour, or if the account is deactivated.
 *
 * Fails closed: without ADMIN_SESSION_SECRET no link is ever valid.
 */
import { createHmac, createHash, timingSafeEqual } from "node:crypto";
import { getPool } from "./db";

export const RESET_LINK_MINUTES = 60;

function secret() {
  return process.env.ADMIN_SESSION_SECRET || "";
}

// The "password-reset:" prefix keeps these signatures apart from session cookies (lib/auth.js).
function sign(payload, passwordHash) {
  return createHmac("sha256", secret())
    .update("password-reset:" + payload + ":" + passwordHash)
    .digest("base64url");
}

function safeEqual(a, b) {
  const ha = createHash("sha256").update(String(a)).digest();
  const hb = createHash("sha256").update(String(b)).digest();
  return timingSafeEqual(ha, hb);
}

/** A reset token for a member row ({ id, password_hash }). */
export function createResetToken(member) {
  const payload = Buffer.from(
    JSON.stringify({ m: member.id, exp: Date.now() + RESET_LINK_MINUTES * 60 * 1000 })
  ).toString("base64url");
  return payload + "." + sign(payload, member.password_hash);
}

/**
 * The active member a reset token belongs to ({ id, password_hash }), or null
 * when the token is forged, expired, already used, or the account is inactive.
 */
export async function memberForResetToken(token) {
  if (!secret() || typeof token !== "string" || token.length > 500) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;

  let id;
  try {
    const { m, exp } = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof exp !== "number" || exp < Date.now() || !Number.isInteger(m)) return null;
    id = m;
  } catch (e) {
    return null;
  }

  const { rows } = await getPool().query(
    "SELECT id, password_hash FROM members WHERE id = $1 AND is_active = true",
    [id]
  );
  const member = rows[0];
  if (!member || !safeEqual(signature, sign(payload, member.password_hash))) return null;
  return member;
}
