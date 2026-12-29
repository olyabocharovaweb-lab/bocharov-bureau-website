import { NextResponse, type NextRequest } from "next/server";

/**
 * /admin without a session cookie → the login page. A convenience, not the protection: the cookie isn't verified
 * here, every page and action calls requireAdmin() (lib/admin/auth.ts).
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasCookie = request.cookies.has("better-auth.session_token") || request.cookies.has("__Secure-better-auth.session_token");
  const response =
    // Server Actions (POST) answer for themselves, so the editor can say that the session has ended.
    hasCookie || pathname === "/admin/login" || request.method === "POST"
      ? NextResponse.next()
      : NextResponse.redirect(new URL("/admin/login", request.url));
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = { matcher: ["/admin", "/admin/:path*"] };
