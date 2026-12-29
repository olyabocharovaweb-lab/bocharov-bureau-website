import "server-only";
import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";
import { getDb, schema } from "./db";

/** Counts a hit and says whether it is within `max` per `seconds`. One atomic statement, shared by all instances. */
export async function withinLimit(name: string, subject: string, max: number, seconds: number): Promise<boolean> {
  const t = schema.requestLimits;
  const key = `${name}:${createHash("sha256").update(subject).digest("hex")}`;
  const [row] = await getDb()
    .insert(t)
    .values({ key, count: 1, resetAt: sql`now() + make_interval(secs => ${seconds})` })
    .onConflictDoUpdate({
      target: t.key,
      set: {
        count: sql`case when ${t.resetAt} < now() then 1 else ${t.count} + 1 end`,
        resetAt: sql`case when ${t.resetAt} < now() then now() + make_interval(secs => ${seconds}) else ${t.resetAt} end`,
      },
    })
    .returning({ count: t.count });
  return row.count <= max;
}

/** Client address. On Vercel the platform sets x-forwarded-for itself, so a visitor can't forge it. */
export const clientIp = (headers: Headers) => headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";

/** True when a browser request comes from a page of this site (Route Handlers; Server Actions check it themselves). */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return !!origin && new URL(origin).host === host;
  } catch {
    return false;
  }
}
