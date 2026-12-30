import type { Metadata } from "next";
import { NewPost } from "@/components/admin/NewPost";
import { PostList } from "@/components/admin/PostList";
import { KeepFresh } from "@/components/admin/Ui";
import { formatDate } from "@/content/blog";
import { adminPosts } from "@/lib/admin/queries";

export const metadata: Metadata = { title: "Posts | Admin" };

export default async function PostsPage() {
  const posts = await adminPosts();
  return (
    <div className="flex flex-col gap-24">
      <div className="flex min-h-40 items-center justify-between gap-16">
        <h1 className="heading-h5-large">Posts</h1>
        {posts.length > 0 && <NewPost />}
      </div>
      <KeepFresh count={posts.length} />
      <PostList
        posts={posts.map(({ publishedAt, updatedAt, status, ...p }) => ({
          ...p,
          published: status === "published",
          date: status === "published" && publishedAt ? formatDate(publishedAt) : `Edited ${formatDate(updatedAt)}`,
        }))}
      />
    </div>
  );
}
