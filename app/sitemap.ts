import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { isPublished, workEntries } from "@/content/cases";
import { listPosts } from "@/lib/blog/queries";
import { siteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Built per request: a prerendered sitemap.xml stays stale on Vercel after a post changes. The posts are cached.
  await connection();
  const pages = ["", "/work", "/about", "/blog", "/contact"];
  const cases = workEntries.filter((e) => isPublished(e) && e.page).map((e) => `/work/${e.slug}`);
  const posts = await listPosts();
  return [
    ...[...pages, ...cases].map((path) => ({ url: `${siteUrl}${path}` })),
    ...posts.map((p) => ({ url: `${siteUrl}/blog/${p.slug}`, lastModified: p.publishedAt })),
  ];
}
