import type { MetadataRoute } from "next";
import { isPublished, workEntries } from "@/content/cases";
import { listPosts } from "@/lib/blog/queries";
import { siteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ["", "/work", "/about", "/blog", "/contact"];
  const cases = workEntries.filter((e) => isPublished(e) && e.page).map((e) => `/work/${e.slug}`);
  const posts = await listPosts();
  return [
    ...[...pages, ...cases].map((path) => ({ url: `${siteUrl}${path}` })),
    ...posts.map((p) => ({ url: `${siteUrl}/blog/${p.slug}`, lastModified: p.publishedAt })),
  ];
}
