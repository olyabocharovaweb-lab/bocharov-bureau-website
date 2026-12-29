import "server-only";
import { and, desc, eq, lte } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { getDb, schema } from "@/lib/db";
import { readingMinutes, SLUG, type ArticleDoc } from "./content";

/**
 * Public reads. They return published posts only and are cached until an admin saves something:
 * the actions in lib/admin/actions.ts call updateTag(BLOG_TAG).
 */
export const BLOG_TAG = "posts";

export type Cover = { src: string; width: number; height: number; alt: string };
export type PostCardData = { slug: string; title: string; excerpt: string; publishedAt: Date; cover: Cover | null };
export type Post = PostCardData & {
  content: ArticleDoc;
  minutes: number;
  updatedAt: Date;
  seoTitle: string;
  seoDescription: string;
};

const { posts, media } = schema;
const isPublic = () => and(eq(posts.status, "published"), lte(posts.publishedAt, new Date()));

type Row = { post: typeof posts.$inferSelect; cover: typeof media.$inferSelect | null };

export const toCover = (post: { coverAlt: string }, m: Row["cover"]): Cover | null =>
  m && { src: m.url, width: m.width, height: m.height, alt: post.coverAlt };

/** Full article data; also used by the admin preview, which passes drafts. */
export const toPost = ({ post, cover }: Row): Post => ({
  slug: post.slug,
  title: post.title,
  excerpt: post.excerpt,
  publishedAt: post.publishedAt ?? post.updatedAt,
  updatedAt: post.updatedAt,
  cover: toCover(post, cover),
  content: post.content,
  minutes: readingMinutes(post.content),
  seoTitle: post.seoTitle,
  seoDescription: post.seoDescription,
});

export async function listPosts(): Promise<PostCardData[]> {
  "use cache";
  cacheTag(BLOG_TAG);
  cacheLife("max");
  const rows = await getDb()
    .select({ slug: posts.slug, title: posts.title, excerpt: posts.excerpt, publishedAt: posts.publishedAt, coverAlt: posts.coverAlt, cover: media })
    .from(posts)
    .leftJoin(media, eq(posts.coverId, media.id))
    .where(isPublic())
    .orderBy(desc(posts.publishedAt));
  return rows.map(({ cover, coverAlt, publishedAt, ...p }) => ({ ...p, publishedAt: publishedAt!, cover: toCover({ coverAlt }, cover) }));
}

export async function getPost(slug: string): Promise<Post | null> {
  "use cache";
  cacheTag(BLOG_TAG);
  cacheLife("max");
  if (!SLUG.test(slug) || slug.length > 100) return null;
  const [row] = await getDb()
    .select({ post: posts, cover: media })
    .from(posts)
    .leftJoin(media, eq(posts.coverId, media.id))
    .where(and(eq(posts.slug, slug), isPublic()));
  return row ? toPost(row) : null;
}
