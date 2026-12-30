import type { media, posts } from "@/lib/db/schema";
import { parseDoc, slugify, type ArticleDoc } from "@/lib/blog/content";
import type { Uploaded } from "./upload";

/** The post as the editor holds it. Shared by the page, the save action and the editor. */
export type EditablePost = {
  id: string;
  version: number;
  status: "draft" | "published";
  title: string;
  slug: string;
  excerpt: string;
  content: ArticleDoc;
  cover: Uploaded | null;
  coverAlt: string;
  seoTitle: string;
  seoDescription: string;
  date: string;
};

/** The address of a draft that has no address yet */
export const isPlaceholder = (slug: string) => /^draft-[0-9a-f]{8}$/.test(slug);

export const toEditable = ({ post, cover }: { post: typeof posts.$inferSelect; cover: typeof media.$inferSelect | null }): EditablePost => ({
  id: post.id,
  version: post.version,
  status: post.status,
  title: post.title === "Untitled" ? "" : post.title,
  slug: isPlaceholder(post.slug) ? "" : post.slug,
  excerpt: post.excerpt,
  content: post.content,
  cover: cover && { id: cover.id, url: cover.url, width: cover.width, height: cover.height },
  coverAlt: post.coverAlt,
  seoTitle: post.seoTitle,
  seoDescription: post.seoDescription,
  date: post.publishedAt?.toISOString().slice(0, 10) ?? "",
});

/** Equal for two posts that say the same, whether they come from the editor or from the database. */
export const signature = (p: EditablePost) =>
  JSON.stringify([...[p.title, p.excerpt, p.coverAlt, p.seoTitle, p.seoDescription].map((s) => s.trim()), p.cover?.id, parseDoc(p.content)]);

export const isSame = (a: EditablePost, b: EditablePost) => slugify(a.slug) === slugify(b.slug) && a.date === b.date && signature(a) === signature(b);

/* ── Unsaved changes, kept in this browser. `version` = the one they are based on. Storage may be full or forbidden. ── */

/** `later` = what was typed while an earlier copy still waits for an answer: neither may replace the other. */
const key = (id: string, later = false) => `admin-unsaved-${id}${later ? "-later" : ""}`;

export function readCopy(id: string, later = false): EditablePost | null {
  try {
    const copy = JSON.parse(localStorage.getItem(key(id, later)) ?? "null") as EditablePost | null;
    const content = parseDoc(copy?.content);
    const texts = [copy?.title, copy?.slug, copy?.excerpt, copy?.coverAlt, copy?.seoTitle, copy?.seoDescription, copy?.date];
    return copy && content && copy.id === id && Number.isInteger(copy.version) && texts.every((t) => typeof t === "string") ? { ...copy, content } : null;
  } catch {
    return null;
  }
}

/** Drops both copies, or only the later one. */
export function dropCopy(id: string, later = false) {
  try {
    localStorage.removeItem(key(id, true));
    if (!later) localStorage.removeItem(key(id));
  } catch {}
}

export function writeCopy(post: EditablePost, later = false) {
  try {
    localStorage.setItem(key(post.id, later), JSON.stringify(post));
  } catch {
    // An older copy would bring back outdated text
    dropCopy(post.id, later);
  }
}

/* ── The last saved state of the posts edited in this tab. Autosaves don't refresh the pages Next remembers,
      so Back and Forward can bring a post that is older than what was saved here. ── */

const saved = new Map<string, EditablePost>();

export const rememberSaved = (post: EditablePost) => void saved.set(post.id, post);

export function newestSaved(post: EditablePost) {
  const mine = saved.get(post.id);
  return mine && mine.version > post.version ? mine : post;
}

/** Ctrl/Cmd + a letter, in any keyboard layout */
export const isShortcut = (e: KeyboardEvent, letter: string) =>
  (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && (e.code === `Key${letter}` || e.key.toUpperCase() === letter);
