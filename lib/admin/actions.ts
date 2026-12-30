"use server";

import { randomUUID } from "node:crypto";
import { del } from "@vercel/blob";
import { and, eq, sql } from "drizzle-orm";
import { refresh, revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { isPlaceholder, toEditable, type EditablePost } from "@/components/admin/EditorData";
import { docText, emptyDoc, parseDoc, SLUG } from "@/lib/blog/content";
import { BLOG_TAG } from "@/lib/blog/queries";
import { getDb, schema } from "@/lib/db";
import { audit } from "./audit";
import { getAdmin, ownerEmails, requireAdmin } from "./auth";
import { adminMedia, adminPost } from "./queries";

/** Every action is a public endpoint: the session check comes first, then the input is validated. */

const { posts, media, user } = schema;
const uuid = z.uuid();

/** Refreshes the blog at once. The path is dropped too: with the tag alone the old page is served one more time. */
function refreshBlog(slug: string) {
  updateTag(BLOG_TAG);
  revalidatePath(`/blog/${slug}`);
}

export type ActionResult = { ok: true } | { ok: false; error: string };
const fail = (error: string): ActionResult => ({ ok: false, error });

/** A Postgres error by its code, also when Drizzle wraps it */
const hasCode = (e: unknown, code: string): boolean =>
  !!e && typeof e === "object" && (("code" in e && e.code === code) || ("cause" in e && hasCode(e.cause, code)));
const DUPLICATE = "23505";
const MISSING_REFERENCE = "23503";

export async function createPost() {
  const admin = await requireAdmin();
  const [post] = await getDb()
    .insert(posts)
    .values({ title: "Untitled", slug: `draft-${randomUUID().slice(0, 8)}`, content: emptyDoc })
    .returning({ id: posts.id });
  await audit(admin, "post.create", post.id);
  redirect(`/admin/posts/${post.id}`);
}

const postInput = z.object({
  id: uuid,
  version: z.int().positive(),
  title: z.string().trim().min(1, "Add a title.").max(200, "The title is longer than 200 characters."),
  slug: z.string().trim().max(100, "The address is longer than 100 characters.").regex(SLUG, "The address may contain only a–z, 0–9 and single hyphens."),
  excerpt: z.string().trim().max(400, "The summary is longer than 400 characters."),
  coverId: uuid.nullable(),
  coverAlt: z.string().trim().max(300, "The cover description is longer than 300 characters."),
  seoTitle: z.string().trim().max(120, "The search title is longer than 120 characters."),
  seoDescription: z.string().trim().max(320, "The search description is longer than 320 characters."),
  /** YYYY-MM-DD, or empty = today when published */
  date: z.union([z.literal(""), z.iso.date("The date is not valid.")]),
  /** What to do with the status: keep it, publish, or turn back into a draft */
  intent: z.enum(["save", "publish", "unpublish"]),
});
export type PostInput = z.infer<typeof postInput>;
export type SaveResult =
  | { ok: true; version: number; status: "draft" | "published"; slug: string; date: string }
  /** `current` = the post as it is in the database, sent with a conflict */
  | { ok: false; error: string; kind?: "session" | "address" | "conflict"; current?: EditablePost };

/** The post was saved by someone else since `version` was read: the editor gets their version and asks what to keep. */
async function conflict(id: string): Promise<SaveResult> {
  const row = await adminPost(id);
  if (!row) return { ok: false, error: "This post no longer exists." };
  return { ok: false, kind: "conflict", error: "This post was changed in another tab or by another admin.", current: toEditable(row) };
}

export async function savePost(input: PostInput, content: unknown): Promise<SaveResult> {
  // Not requireAdmin(): its redirect would take the unsaved text away with the page.
  const admin = await getAdmin();
  if (!admin) return { ok: false, kind: "session", error: "Your session has ended. Sign in in another tab, then save again." };
  const parsed = postInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const doc = parseDoc(content);
  if (!doc) return { ok: false, error: "The text is too long or damaged." };
  const { id, version, intent, date, ...fields } = parsed.data;

  const db = getDb();
  const [current] = await db.select({ version: posts.version, status: posts.status, slug: posts.slug, publishedAt: posts.publishedAt }).from(posts).where(eq(posts.id, id));
  if (!current) return { ok: false, error: "This post no longer exists." };
  if (current.version !== version) return conflict(id);

  const status = intent === "publish" ? "published" : intent === "unpublish" ? "draft" : current.status;
  if (current.status === "published" && status === "published" && fields.slug !== current.slug) {
    return { ok: false, error: "The address of a published post can't change: existing links would break. Unpublish it first." };
  }
  if (status === "published") {
    if (!docText(doc)) return { ok: false, error: "Add some text before publishing." };
    if (isPlaceholder(fields.slug)) return { ok: false, error: "Set the address before publishing." };
    if (fields.coverId && !fields.coverAlt) return { ok: false, error: "Describe the cover image before publishing." };
  }

  // An unchanged day keeps its exact time, so posts from one day stay in order.
  const now = new Date();
  const day = (d: Date) => d.toISOString().slice(0, 10);
  let publishedAt: Date | null = null;
  if (date) publishedAt = current.publishedAt && date === day(current.publishedAt) ? current.publishedAt : date === day(now) ? now : new Date(date);
  if (status === "published") {
    // «Today» east of Greenwich can still be tomorrow in UTC.
    const ahead = publishedAt ? publishedAt.getTime() - now.getTime() : 0;
    if (ahead > 14 * 60 * 60 * 1000) return { ok: false, error: "The publication date is in the future." };
    if (!publishedAt || ahead > 0) publishedAt = now;
  }

  // A draft is always saved: when its address is taken, it gets the next free one.
  const base = fields.slug.slice(0, 90).replace(/-+$/, "");
  const free = [...[2, 3, 4, 5, 6, 7, 8, 9].map((n) => `${base}-${n}`), `${base}-${randomUUID().slice(0, 8)}`];
  for (const slug of status === "draft" ? [fields.slug, ...free] : [fields.slug]) {
    try {
      const [saved] = await db
        .update(posts)
        .set({ ...fields, slug, content: doc, status, publishedAt, updatedAt: now, version: sql`${posts.version} + 1` })
        .where(and(eq(posts.id, id), eq(posts.version, version)))
        .returning({ version: posts.version });
      if (!saved) return conflict(id);
      // Drafts save themselves every few seconds: only changes to the site are recorded.
      if (intent !== "save" || status === "published") await audit(admin, `post.${intent}`, id);
      if (status === "published" || current.status === "published") refreshBlog(slug);
      if (current.status === "published" && current.slug !== slug) refreshBlog(current.slug);
      return { ok: true, version: saved.version, status, slug, date: publishedAt ? day(publishedAt) : "" };
    } catch (e) {
      if (hasCode(e, MISSING_REFERENCE)) return { ok: false, error: "The cover image was deleted from the library. Choose another one." };
      if (!hasCode(e, DUPLICATE)) throw e;
    }
  }
  return { ok: false, kind: "address", error: "Another post already has this address." };
}

export async function deletePost(id: string) {
  const admin = await requireAdmin();
  const [gone] = await getDb().delete(posts).where(eq(posts.id, uuid.parse(id))).returning({ title: posts.title, slug: posts.slug });
  if (gone) {
    await audit(admin, "post.delete", gone.title);
    refreshBlog(gone.slug);
  }
  redirect("/admin");
}

/** The uploaded images, for the picker in the editor. */
export async function listMedia() {
  await requireAdmin();
  return (await adminMedia()).map(({ id, url, width, height, usedIn }) => ({ id, url, width, height, usedIn }));
}

/** Deletes an image that no post uses. */
export async function deleteMedia(id: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  const file = (await adminMedia()).find((m) => m.id === id);
  if (!file) return fail("This image no longer exists.");
  if (file.usedIn.length) return fail(`Used in «${file.usedIn[0]}».`);
  await del(file.url);
  await getDb().delete(media).where(eq(media.id, file.id));
  await audit(admin, "media.delete", file.url);
  refresh();
  return { ok: true };
}

export async function addAdmin(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const email = z.email().max(320).safeParse(String(form.get("email") ?? "").trim().toLowerCase());
  if (!email.success) return fail("Enter a valid e-mail address.");
  const [added] = await getDb()
    .insert(user)
    .values({ id: randomUUID(), name: email.data, email: email.data })
    .onConflictDoNothing()
    .returning({ id: user.id });
  if (!added) return fail("This address already has access.");
  await audit(admin, "admin.add", email.data);
  refresh();
  return { ok: true };
}

/** Removes access; the person's sessions are deleted with the row. */
export async function removeAdmin(id: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (id === admin.id) return fail("You can't remove yourself.");
  const db = getDb();
  const [target] = await db.select({ email: user.email }).from(user).where(eq(user.id, String(id)));
  if (!target) return fail("This admin no longer exists.");
  if (ownerEmails().includes(target.email)) return fail("Owners are set in ADMIN_EMAILS and can't be removed here.");
  await db.delete(user).where(eq(user.id, id));
  await audit(admin, "admin.remove", target.email);
  refresh();
  return { ok: true };
}
