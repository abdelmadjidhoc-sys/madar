/**
 * Guards the team backend. Anyone without a correctly signed session cookie is
 * sent to the login page (pages) or gets a 401 (API). The login, sign-up and
 * forgot-password pages and endpoints stay open. This only checks the cookie signature (the
 * proxy doesn't touch the database); the pages and every API handler load the
 * member from the database and check their role (lib/auth.js), so this is
 * not the only line of defense.
 *
 * It also keeps active members logged in: once a session cookie is a day old,
 * every visit re-issues it with a fresh 90-day expiry (lib/auth.js).
 */
import { NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  getSessionMemberId,
  getSessionToken,
  refreshedSessionToken,
  sessionCookieOptions,
} from "@/lib/auth";

const OPEN_PATHS = [
  "/adminmadar/login",
  "/adminmadar/signup",
  "/adminmadar/forgot",
  "/adminmadar/reset",
  "/api/admin/login",
  "/api/admin/signup",
  "/api/admin/password/forgot",
  "/api/admin/password/reset",
  "/api/admin/logout",
];

export function proxy(request) {
  const { pathname } = request.nextUrl;
  if (pathname === "/api/admin/logout") return NextResponse.next();

  if (getSessionMemberId(request) !== null) {
    const response = NextResponse.next();
    const fresh = refreshedSessionToken(getSessionToken(request));
    if (fresh) response.cookies.set(SESSION_COOKIE, fresh, sessionCookieOptions());
    return response;
  }

  if (OPEN_PATHS.includes(pathname)) return NextResponse.next();

  // CV links are opened straight from the Excel export: log in, then come back to the file.
  const { searchParams } = request.nextUrl;
  if (pathname === "/api/admin/applications" && searchParams.has("cv")) {
    const login = new URL("/adminmadar/login", request.url);
    login.searchParams.set("next", pathname + "?" + searchParams.toString());
    return NextResponse.redirect(login);
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.redirect(new URL("/adminmadar/login", request.url));
}

export const config = {
  matcher: ["/adminmadar/:path*", "/api/admin/:path*"],
};
