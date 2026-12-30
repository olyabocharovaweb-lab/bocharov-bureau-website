import "server-only";
import { randomUUID } from "node:crypto";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { emailOTP } from "better-auth/plugins/email-otp";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after, connection } from "next/server";
import { cache } from "react";
import { getDb, schema } from "@/lib/db";
import { isSameOrigin } from "@/lib/rate-limit";
import { sendLoginCode } from "./mail";

/**
 * Admin sign-in: an 8-digit code sent by e-mail, no passwords and no public sign-up. A row in `user` is an admin;
 * addresses in ADMIN_EMAILS are the owners — their rows are created on the first sign-in and can't be removed in the UI.
 */

export const ownerEmails = () =>
  (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

/** BETTER_AUTH_URL is optional: on Vercel the address comes from the deployment itself. */
function baseURL() {
  if (process.env.BETTER_AUTH_URL) return process.env.BETTER_AUTH_URL;
  const { VERCEL_ENV, VERCEL_PROJECT_PRODUCTION_URL, VERCEL_BRANCH_URL, VERCEL_URL } = process.env;
  const host = VERCEL_ENV === "production" ? VERCEL_PROJECT_PRODUCTION_URL : (VERCEL_BRANCH_URL ?? VERCEL_URL);
  return host ? `https://${host}` : "http://localhost:3000";
}

const createAuth = () => {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("BETTER_AUTH_SECRET is not set (32+ characters, docs/blog-admin.md).");
  return betterAuth({
    appName: "Bocharov Bureau",
    baseURL: baseURL(),
    // The site has several addresses (its domain, *.vercel.app): a request from a page of the same address is always its own.
    trustedOrigins: (request) => (request && isSameOrigin(request) ? [request.headers.get("origin")] : []),
    secret,
    database: drizzleAdapter(getDb(), { provider: "pg", schema }),
    // Sessions live in the database and are read on every request, so removing an admin signs them out at once.
    session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24, cookieCache: { enabled: false } },
    rateLimit: { enabled: true, storage: "database", window: 60, max: 60 },
    advanced: { useSecureCookies: process.env.NODE_ENV === "production" && baseURL().startsWith("https:") },
    plugins: [
      emailOTP({
        otpLength: 8,
        expiresIn: 60 * 10,
        allowedAttempts: 3,
        storeOTP: "hashed",
        disableSignUp: true,
        rateLimit: { window: 60, max: 5 },
        // Sent after the response, so its timing doesn't tell whether the address belongs to an admin.
        sendVerificationOTP: async ({ email, otp, type }) => {
          if (type !== "sign-in") return;
          after(() =>
            sendLoginCode(email, otp).catch((e: unknown) => console.error("Login code was not sent:", e instanceof Error ? e.message : e)),
          );
        },
      }),
    ],
  });
};

let auth: ReturnType<typeof createAuth> | undefined;
export const getAuth = () => (auth ??= createAuth());

/** Creates the row of an ADMIN_EMAILS owner before their first code is sent. */
export async function ensureOwner(email: string) {
  if (!ownerEmails().includes(email)) return;
  await getDb().insert(schema.user).values({ id: randomUUID(), name: email, email }).onConflictDoNothing();
}

export type Admin = { id: string; email: string };

/** The signed-in admin or null. Read once per request. */
export const getAdmin = cache(async (): Promise<Admin | null> => {
  await connection(); // never during a prerender: the session is read only for a real request
  const s = await getAuth().api.getSession({ headers: await headers() });
  return s ? { id: s.user.id, email: s.user.email } : null;
});

/**
 * Must be the first line of every admin page, Server Action and data function. proxy.ts only redirects visitors
 * without a cookie; this is the real check.
 */
export async function requireAdmin(): Promise<Admin> {
  return (await getAdmin()) ?? redirect("/admin/login");
}
