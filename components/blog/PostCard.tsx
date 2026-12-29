import Image from "next/image";
import Link from "next/link";
import { formatDate } from "@/content/blog";
import type { PostCardData } from "@/lib/blog/queries";

const SIZES =
  "(max-width: 767px) calc(100vw - 40px), (max-width: 1023px) calc(50vw - 38px), (min-width: 1440px) 674px, calc(50vw - 46px)";

/** Blog card, built like Case card (260:64): photo radius/sm, gap 14, Heading/H6, Mono/Body. Covers are cropped to 3:2. */
export function PostCard({ post, eager = false }: { post: PostCardData; eager?: boolean }) {
  return (
    <Link href={`/blog/${post.slug}`} className="flex flex-col items-start gap-14">
      {post.cover ? (
        <Image
          src={post.cover.src}
          alt={post.cover.alt}
          width={post.cover.width}
          height={post.cover.height}
          sizes={SIZES}
          loading={eager ? "eager" : "lazy"}
          className="aspect-post-cover w-full rounded-sm object-cover"
        />
      ) : (
        <div className="aspect-post-cover w-full rounded-sm bg-bg-stage" aria-hidden="true" />
      )}
      <div className="flex w-full items-start justify-between gap-24">
        <h2 className="min-w-0 flex-1 text-text-primary heading-h6">{post.title}</h2>
        <p className="shrink-0 whitespace-nowrap text-text-secondary mono-body">
          <time dateTime={post.publishedAt.toISOString()}>{formatDate(post.publishedAt)}</time>
        </p>
      </div>
      {post.excerpt && <p className="w-full text-text-secondary body-s">{post.excerpt}</p>}
    </Link>
  );
}
