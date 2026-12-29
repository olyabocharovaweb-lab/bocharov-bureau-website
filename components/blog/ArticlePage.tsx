import Image from "next/image";
import Link from "next/link";
import { Cta, Footer, Nav } from "@/components/ds";
import { blog, formatDate } from "@/content/blog";
import type { Post, PostCardData } from "@/lib/blog/queries";
import { config } from "@/lib/config";
import { ArticleBody } from "./ArticleBody";
import { PostCard } from "./PostCard";

const PX = "px-20 md:px-32 lg:px-40";
const FULL =
  "(max-width: 767px) calc(100vw - 40px), (max-width: 1023px) calc(100vw - 64px), (min-width: 1440px) 1360px, calc(100vw - 80px)";

/** One article. No Figma frame: the hero and the label / text columns follow the case pages. Also the admin preview. */
export function ArticlePage({ post, more = [] }: { post: Post; more?: PostCardData[] }) {
  return (
    <>
      <div className="mx-auto w-full max-w-page">
        <Nav />
        <main>
          <article>
            <header className={`flex w-full flex-col items-start gap-24 pt-32 lg:gap-28 lg:pt-72 ${PX}`}>
              <p className="text-text-secondary mono-label">
                <Link href="/blog">← {blog.back}</Link>
              </p>
              <h1 className="w-full text-text-primary heading-h2 lg:heading-xl">{post.title}</h1>
              {post.excerpt && <p className="w-full max-w-article text-text-secondary body-l lg:body-xl">{post.excerpt}</p>}
            </header>
            {post.cover && (
              <div className={`pt-40 ${PX}`}>
                <Image
                  src={post.cover.src}
                  alt={post.cover.alt}
                  width={post.cover.width}
                  height={post.cover.height}
                  sizes={FULL}
                  loading="eager"
                  fetchPriority="high"
                  className="aspect-post-cover w-full rounded-sm object-cover"
                />
              </div>
            )}
            <div className={`flex w-full flex-col gap-24 pt-40 lg:flex-row lg:justify-between lg:pt-72 ${PX}`}>
              <div className="flex flex-col items-start gap-6 text-text-secondary mono-label">
                <time dateTime={post.publishedAt.toISOString()}>{formatDate(post.publishedAt)}</time>
                <p>{blog.minutes(post.minutes)}</p>
              </div>
              <div className="w-full min-w-0 lg:max-w-article">
                <ArticleBody doc={post.content} />
              </div>
            </div>
          </article>
          {more.length > 0 && (
            <section className={`flex w-full flex-col items-start gap-32 pt-72 lg:pt-section ${PX}`}>
              <h2 className="text-text-primary heading-h2 lg:display-s">{blog.more}</h2>
              <div className="grid w-full grid-cols-1 gap-32 md:grid-cols-2 md:gap-12">
                {more.map((p) => (
                  <PostCard key={p.slug} post={p} />
                ))}
              </div>
            </section>
          )}
          <Cta heading={blog.cta.heading} primary={blog.cta.button} primaryHref={config.CONTACT_URL} secondary={null} />
          <div className="h-72 lg:h-120" />
        </main>
      </div>
      <Footer />
    </>
  );
}
