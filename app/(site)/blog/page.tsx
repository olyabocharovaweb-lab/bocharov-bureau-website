import type { Metadata } from "next";
import { PostCard, PostLead } from "@/components/blog/PostCard";
import { Cta, Footer, Nav, PageHero } from "@/components/ds";
import { blog } from "@/content/blog";
import { listPosts } from "@/lib/blog/queries";
import { config } from "@/lib/config";

export const metadata: Metadata = {
  title: blog.seo.title,
  description: blog.seo.description,
  alternates: { canonical: "/blog", types: { "application/rss+xml": "/blog/rss.xml" } },
  openGraph: { title: blog.seo.title, description: blog.seo.description, type: "website", url: "/blog" },
};

/** /blog — published posts, newest first. Prerendered; refreshed when an admin publishes or edits a post. */
export default async function BlogPage() {
  const posts = await listPosts();
  // With an odd number the newest one takes a whole row, so no card is ever left alone beside an empty half
  const lead = posts.length % 2 ? posts[0] : null;
  return (
    <>
      <div className="mx-auto w-full max-w-page">
        <Nav />
        <main>
          <PageHero lede={blog.lede} meta={posts.length ? [blog.count(posts.length)] : []}>
            <h1 className="w-full text-text-primary display-wordmark-s lg:display-wordmark">{blog.title}</h1>
          </PageHero>
          {posts.length ? (
            <div className="grid w-full grid-cols-1 gap-x-12 gap-y-40 px-20 pt-40 md:grid-cols-2 md:px-32 lg:gap-y-72 lg:px-40 lg:pt-72">
              {lead && <PostLead post={lead} />}
              {posts.slice(lead ? 1 : 0).map((p, i) => (
                <PostCard key={p.slug} post={p} eager={!lead && i < 2} />
              ))}
            </div>
          ) : (
            <p className="px-20 pt-40 text-text-secondary body-l md:px-32 lg:px-40 lg:pt-72">{blog.empty}</p>
          )}
          <Cta heading={blog.cta.heading} primary={blog.cta.button} primaryHref={config.CONTACT_URL} secondary={null} />
          <div className="h-72 lg:h-120" />
        </main>
      </div>
      <Footer />
    </>
  );
}
