import { ensureOwner, getAuth } from "@/lib/admin/auth";
import { withinLimit } from "@/lib/rate-limit";

/**
 * Better Auth endpoints. Only what the admin sign-in uses is reachable; everything else the library offers
 * (changing the e-mail, profile updates, other code types…) answers 404.
 */
const SEND = "/api/auth/email-otp/send-verification-otp";
const POST_PATHS = new Set([SEND, "/api/auth/sign-in/email-otp", "/api/auth/sign-out"]);

export async function POST(request: Request) {
  const { pathname } = new URL(request.url);
  if (!POST_PATHS.has(pathname)) return new Response(null, { status: 404 });

  const raw = await request.text();
  if (pathname === SEND) {
    let body: { email?: unknown; type?: unknown } | null = null;
    try {
      body = JSON.parse(raw);
    } catch {
      // answered as invalid below
    }
    if (typeof body?.email !== "string" || body.email.length > 320 || body.type !== "sign-in") {
      return Response.json({ message: "Invalid request" }, { status: 400 });
    }
    const email = body.email.trim().toLowerCase();
    // Per address, on top of the library's per-IP limit: nobody can flood an admin's inbox from many IPs.
    if (!(await withinLimit("login-code", email, 10, 60 * 60))) {
      return Response.json({ message: "Too many requests" }, { status: 429 });
    }
    await ensureOwner(email);
  }
  // The body is read once here and passed on as a fresh request.
  return getAuth().handler(new Request(request.url, { method: "POST", headers: request.headers, body: raw }));
}
