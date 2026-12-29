import { blog } from "@/content/blog";
import { listPosts } from "@/lib/blog/queries";
import { siteUrl } from "@/lib/site";

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c] ?? c);

/** RSS 2.0 feed of the published posts. */
export async function GET() {
  const items = (await listPosts())
    .map((p) => {
      const url = `${siteUrl}/blog/${p.slug}`;
      return `<item><title>${esc(p.title)}</title><link>${url}</link><guid>${url}</guid><pubDate>${p.publishedAt.toUTCString()}</pubDate><description>${esc(p.excerpt)}</description></item>`;
    })
    .join("");
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${esc(blog.seo.title)}</title><link>${siteUrl}/blog</link><description>${esc(blog.seo.description)}</description><language>en</language>${items}</channel></rss>`,
    { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } },
  );
}
