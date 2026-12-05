/**
 * POST /api/admin/members/password  { id, password }
 * Sets a new password on a member's account. Only the system admin (مدير النظام)
 * can do this, because whoever sets a password can log in as that member.
 * The member gets an email saying their password was changed (never the
 * password itself).
 */
import { authorize } from "@/lib/auth";
import { getPool } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { notifyPasswordChanged } from "@/lib/notifications";
import { siteOrigin } from "@/lib/siteOrigin";

const fail = (error, status = 400) => Response.json({ ok: false, error }, { status });

export async function POST(request) {
  const { member: actor, denied } = await authorize(request, (role) => role === "admin");
  if (denied) return denied;

  const body = await request.json().catch(() => ({}));
  if (!Number.isInteger(body.id)) return fail("عضو غير معروف");
  const password = typeof body.password === "string" ? body.password : "";
  if (password.length < 8) return fail("كلمة المرور يجب أن تكون 8 أحرف على الأقل");
  if (password.length > 200) return fail("كلمة المرور طويلة جدًا");

  let updated;
  try {
    const result = await getPool().query("UPDATE members SET password_hash = $1 WHERE id = $2 RETURNING id", [
      hashPassword(password),
      body.id,
    ]);
    updated = result.rows[0];
  } catch (e) {
    console.error("set member password failed", e);
    return fail("تعذّر حفظ كلمة المرور. حاول مرة أخرى", 500);
  }
  if (!updated) return fail("العضو غير موجود", 404);

  // No email when the admin changes their own password: they already know.
  if (updated.id !== actor.id) {
    await notifyPasswordChanged({ memberId: updated.id, origin: siteOrigin(request) });
  }
  return Response.json({ ok: true });
}
