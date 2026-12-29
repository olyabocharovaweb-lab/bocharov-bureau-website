import { notFound } from "next/navigation";
import { PostEditor } from "@/components/admin/PostEditor";
import { adminPost } from "@/lib/admin/queries";

export default async function EditPostPage({ params }: PageProps<"/admin/posts/[id]">) {
  const row = await adminPost((await params).id);
  if (!row) notFound();
  const { post, cover } = row;
  return (
    <PostEditor
      key={post.id}
      post={{
        id: post.id,
        version: post.version,
        status: post.status,
        title: post.title === "Untitled" ? "" : post.title,
        slug: post.slug.startsWith("draft-") ? "" : post.slug,
        excerpt: post.excerpt,
        content: post.content,
        cover: cover && { id: cover.id, url: cover.url, width: cover.width, height: cover.height },
        coverAlt: post.coverAlt,
        seoTitle: post.seoTitle,
        seoDescription: post.seoDescription,
        date: post.publishedAt?.toISOString().slice(0, 10) ?? "",
      }}
    />
  );
}
