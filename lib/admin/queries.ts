import "server-only";
import { asc, desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { ownerEmails, requireAdmin } from "./auth";

/** Admin reads: never cached, each one checks the session itself. */

const { posts, media, user } = schema;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function adminPosts() {
  await requireAdmin();
  return getDb()
    .select({ id: posts.id, title: posts.title, slug: posts.slug, excerpt: posts.excerpt, cover: media.url, status: posts.status, publishedAt: posts.publishedAt, updatedAt: posts.updatedAt })
    .from(posts)
    .leftJoin(media, eq(posts.coverId, media.id))
    .orderBy(desc(posts.updatedAt));
}

export async function adminPost(id: string) {
  await requireAdmin();
  if (!UUID.test(id)) return null;
  const [row] = await getDb().select({ post: posts, cover: media }).from(posts).leftJoin(media, eq(posts.coverId, media.id)).where(eq(posts.id, id));
  return row ?? null;
}

/** Uploaded images with the posts that use them (as the cover or in the text). */
export async function adminMedia() {
  await requireAdmin();
  const [files, all] = await Promise.all([
    getDb().select().from(media).orderBy(desc(media.createdAt)),
    getDb().select({ title: posts.title, coverId: posts.coverId, content: posts.content }).from(posts),
  ]);
  const texts = all.map((p) => ({ ...p, json: JSON.stringify(p.content) }));
  return files.map((f) => ({ ...f, usedIn: texts.filter((p) => p.coverId === f.id || p.json.includes(f.url)).map((p) => p.title) }));
}

export async function adminUsers() {
  const me = await requireAdmin();
  const owners = ownerEmails();
  const rows = await getDb().select({ id: user.id, email: user.email, createdAt: user.createdAt }).from(user).orderBy(asc(user.createdAt));
  return rows.map((u) => ({ ...u, isOwner: owners.includes(u.email), isMe: u.id === me.id }));
}
