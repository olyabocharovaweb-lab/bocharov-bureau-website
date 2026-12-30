import Image from "next/image";
import Link from "next/link";
import { formatDate } from "@/content/blog";
import { cn } from "@/lib/cn";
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

/**
 * The newest post across the whole row of /blog. From 1024 on the same two columns as the cards: cover left; title and excerpt at its
 * top edge, date at its bottom edge. A cover wider than 3:2 is not cropped here: there is no neighbour to line up with.
 */
export function PostLead({ post }: { post: PostCardData }) {
  const { cover } = post;
  const wide = cover && cover.width / cover.height > 3 / 2;
  return (
    <Link href={`/blog/${post.slug}`} className="grid w-full grid-cols-1 gap-14 md:col-span-2 lg:grid-cols-2 lg:gap-x-12">
      {cover ? (
        <Image
          src={cover.src}
          alt={cover.alt}
          width={cover.width}
          height={cover.height}
          sizes={SIZES}
          loading="eager"
          className={cn("w-full self-start rounded-sm", wide ? "h-auto" : "aspect-post-cover object-cover")}
        />
      ) : (
        <div className="aspect-post-cover w-full self-start rounded-sm bg-bg-stage" aria-hidden="true" />
      )}
      <div className="flex flex-col items-start gap-14 lg:justify-between lg:gap-24 lg:pl-20 xl:pl-28">
        <div className="flex w-full flex-col gap-14 xl:gap-24">
          <h2 className="text-text-primary heading-h6 lg:heading-h5 xl:heading-h2">{post.title}</h2>
          {post.excerpt && <p className="text-text-secondary body-s xl:body-l">{post.excerpt}</p>}
        </div>
        <p className="text-text-secondary mono-body">
          <time dateTime={post.publishedAt.toISOString()}>{formatDate(post.publishedAt)}</time>
        </p>
      </div>
    </Link>
  );
}
