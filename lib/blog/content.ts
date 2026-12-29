/**
 * Article content: the editor's JSON, reduced to a whitelist. `parseDoc` rebuilds the tree from known nodes and
 * attributes only, so anything else (scripts, styles, event handlers, unknown nodes) never reaches the database.
 * It is rendered by components/blog/ArticleBody.tsx as React elements — no raw HTML anywhere.
 */

export type Mark = { type: "bold" | "italic" | "strike" | "code" } | { type: "link"; attrs: { href: string } };
export type TextNode = { type: "text"; text: string; marks?: Mark[] };
export type ImageAttrs = { src: string; alt: string; width: number; height: number };
export type ArticleNode =
  | TextNode
  | { type: "hardBreak" }
  | { type: "horizontalRule" }
  | { type: "image"; attrs: ImageAttrs }
  | { type: "heading"; attrs: { level: 2 | 3 }; content?: ArticleNode[] }
  | { type: "orderedList"; attrs: { start: number }; content?: ArticleNode[] }
  | { type: "paragraph" | "bulletList" | "listItem" | "blockquote" | "codeBlock"; content?: ArticleNode[] };
export type ArticleDoc = { type: "doc"; content: ArticleNode[] };

export const emptyDoc: ArticleDoc = { type: "doc", content: [{ type: "paragraph" }] };

const MAX_NODES = 5000;
const MAX_DEPTH = 12;
const MAX_TEXT = 100_000;

export const BLOB_HOST_SUFFIX = ".public.blob.vercel-storage.com";

/** Images may only come from our Blob storage. */
export function isMediaUrl(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 1000) return false;
  try {
    const u = new URL(value);
    return u.protocol === "https:" && u.hostname.endsWith(BLOB_HOST_SUFFIX) && u.pathname.startsWith("/blog/");
  } catch {
    return false;
  }
}

/** https:, http:, mailto: and paths on this site («/work», «#part»); never javascript:, data: or «//host». */
export function safeHref(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim();
  if (!v || v.length > 2000 || /[\u0000-\u0020\\]/.test(v)) return null;
  if (/^#/.test(v) || /^\/(?!\/)/.test(v)) return v;
  try {
    const u = new URL(v);
    return ["https:", "http:", "mailto:"].includes(u.protocol) ? v : null;
  } catch {
    return null;
  }
}

type Raw = { type?: unknown; text?: unknown; attrs?: Record<string, unknown>; marks?: unknown; content?: unknown };

const inline = ["text", "hardBreak"];
const blocks = ["paragraph", "heading", "bulletList", "orderedList", "blockquote", "codeBlock", "horizontalRule", "image"];
/** Allowed children per container */
const children: Record<string, string[]> = {
  doc: blocks,
  paragraph: inline,
  heading: inline,
  codeBlock: ["text"],
  bulletList: ["listItem"],
  orderedList: ["listItem"],
  listItem: ["paragraph", "bulletList", "orderedList"],
  blockquote: ["paragraph", "bulletList", "orderedList"],
};

const int = (v: unknown, min: number, max: number) => (Number.isInteger(v) && Number(v) >= min && Number(v) <= max ? Number(v) : null);

function parseMarks(raw: unknown): Mark[] {
  if (!Array.isArray(raw)) return [];
  const marks: Mark[] = [];
  for (const m of raw as Raw[]) {
    if (m?.type === "bold" || m?.type === "italic" || m?.type === "strike" || m?.type === "code") marks.push({ type: m.type });
    if (m?.type === "link") {
      const href = safeHref(m.attrs?.href);
      if (href) marks.push({ type: "link", attrs: { href } });
    }
  }
  return marks;
}

/** Returns the cleaned document, or null when the input isn't a document or is too large. */
export function parseDoc(input: unknown): ArticleDoc | null {
  let nodes = 0;
  let chars = 0;
  let tooLarge = false;

  const list = (raw: unknown, parent: string, depth: number): ArticleNode[] => {
    if (!Array.isArray(raw)) return [];
    const out: ArticleNode[] = [];
    for (const item of raw as Raw[]) {
      if (tooLarge) break;
      if (item && typeof item.type === "string" && children[parent].includes(item.type)) {
        const node = one(item, item.type, depth);
        if (node) out.push(node);
      }
    }
    return out;
  };

  const one = (raw: Raw, type: string, depth: number): ArticleNode | null => {
    if (++nodes > MAX_NODES || depth > MAX_DEPTH) {
      tooLarge = true;
      return null;
    }
    if (type === "text") {
      if (typeof raw.text !== "string" || !raw.text) return null;
      chars += raw.text.length;
      if (chars > MAX_TEXT) tooLarge = true;
      const marks = parseMarks(raw.marks);
      return marks.length ? { type, text: raw.text, marks } : { type, text: raw.text };
    }
    if (type === "hardBreak" || type === "horizontalRule") return { type };
    if (type === "image") {
      const { src, alt, width, height } = raw.attrs ?? {};
      const w = int(width, 1, 10_000);
      const h = int(height, 1, 10_000);
      if (!isMediaUrl(src) || !w || !h) return null;
      return { type, attrs: { src, alt: typeof alt === "string" ? alt.slice(0, 300) : "", width: w, height: h } };
    }
    const content = list(raw.content, type, depth + 1);
    if (type === "heading") return { type, attrs: { level: raw.attrs?.level === 3 ? 3 : 2 }, content };
    if (type === "orderedList") return { type, attrs: { start: int(raw.attrs?.start, 1, 9999) ?? 1 }, content };
    return { type: type as "paragraph" | "bulletList" | "listItem" | "blockquote" | "codeBlock", content };
  };

  const root = input as Raw | null;
  if (!root || root.type !== "doc") return null;
  const content = list(root.content, "doc", 1);
  return tooLarge ? null : { type: "doc", content: content.length ? content : [{ type: "paragraph" }] };
}

/** Plain text of a document (reading time, «is it empty» check). */
export function docText(doc: ArticleDoc): string {
  const walk = (n: ArticleNode): string => {
    if (n.type === "text") return n.text;
    return "content" in n && n.content ? n.content.map(walk).join(n.type === "paragraph" || n.type === "heading" ? "" : " ") + " " : "";
  };
  return doc.content.map(walk).join(" ").replace(/\s+/g, " ").trim();
}

/** Whole minutes at 220 words per minute, at least 1. */
export const readingMinutes = (doc: ArticleDoc) => Math.max(1, Math.round(docText(doc).split(" ").length / 220));

export const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const slugify = (title: string) =>
  title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
