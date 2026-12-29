import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticlePage } from "@/components/blog/ArticlePage";
import { getPost, listPosts } from "@/lib/blog/queries";
import { config } from "@/lib/config";
import { siteUrl } from "@/lib/site";

/** Cache Components need at least one entry; «_» is never a valid slug, so with no posts yet it renders a 404. */
export async function generateStaticParams() {
  const posts = await listPosts();
  return posts.length ? posts.map(({ slug }) => ({ slug })) : [{ slug: "_" }];
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const post = await getPost((await params).slug);
  if (!post) return { robots: { index: false } };
  const title = post.seoTitle || `${post.title} | Bocharov Bureau`;
  const description = post.seoDescription || post.excerpt;
  const url = `/blog/${post.slug}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      type: "article",
      url,
      publishedTime: post.publishedAt.toISOString(),
      modifiedTime: post.updatedAt.toISOString(),
      images: post.cover ? [{ url: post.cover.src, width: post.cover.width, height: post.cover.height, alt: post.cover.alt }] : undefined,
    },
    twitter: { card: post.cover ? "summary_large_image" : "summary" },
  };
}

export default async function Page({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();
  const more = (await listPosts()).filter((p) => p.slug !== slug).slice(0, 2);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.seoDescription || post.excerpt,
    datePublished: post.publishedAt.toISOString(),
    dateModified: post.updatedAt.toISOString(),
    mainEntityOfPage: `${siteUrl}/blog/${post.slug}`,
    ...(post.cover ? { image: post.cover.src } : {}),
    author: { "@type": "Organization", name: config.name, url: siteUrl },
    publisher: { "@type": "Organization", name: config.name, url: siteUrl },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <ArticlePage post={post} more={more} />
    </>
  );
}
