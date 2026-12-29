import Link from "next/link";
import { Button, Tag } from "@/components/ds";
import { formatDate } from "@/content/blog";
import { createPost } from "@/lib/admin/actions";
import { adminPosts } from "@/lib/admin/queries";

export default async function PostsPage() {
  const posts = await adminPosts();
  return (
    <div className="flex flex-col gap-40">
      <div className="flex items-center justify-between gap-24">
        <h1 className="text-text-primary heading-h2">Posts</h1>
        <form action={createPost}>
          <Button type="submit" label="New post" />
        </form>
      </div>
      {posts.length === 0 && <p className="text-text-secondary body-l">No posts yet. Create the first one.</p>}
      <ul>
        {posts.map((p) => (
          <li key={p.id} className="border-t border-border-default">
            <Link href={`/admin/posts/${p.id}`} className="flex flex-wrap items-center justify-between gap-12 py-20">
              <span className="min-w-0 text-text-primary heading-h6">{p.title}</span>
              <span className="flex items-center gap-16 text-text-secondary mono-body">
                {p.status === "published" && p.publishedAt ? formatDate(p.publishedAt) : `Edited ${formatDate(p.updatedAt)}`}
                <Tag label={p.status === "published" ? "Published" : "Draft"} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
