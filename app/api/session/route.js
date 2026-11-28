/**
 * GET /api/session → { loggedIn }
 * Lets the public site header show "لوحة التحكم" instead of "دخول الأعضاء"
 * to a logged-in member. Only checks the cookie signature (no database);
 * the backend itself still checks the member properly.
 */
import { getSessionMemberId } from "@/lib/auth";

export const dynamic = "force-dynamic";

export function GET(request) {
  return Response.json(
    { loggedIn: getSessionMemberId(request) !== null },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
