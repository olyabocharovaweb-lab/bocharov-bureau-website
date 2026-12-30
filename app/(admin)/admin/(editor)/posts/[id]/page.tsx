import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { toEditable } from "@/components/admin/EditorData";
import { PostEditor } from "@/components/admin/PostEditor";
import { adminPost } from "@/lib/admin/queries";
import { siteUrl } from "@/lib/site";

/** One query for the title and the page */
const getPost = cache(adminPost);

export async function generateMetadata({ params }: PageProps<"/admin/posts/[id]">): Promise<Metadata> {
  const row = await getPost((await params).id);
  return row ? { title: `Edit: ${row.post.title}` } : {};
}

export default async function EditPostPage({ params }: PageProps<"/admin/posts/[id]">) {
  const row = await getPost((await params).id);
  if (!row) notFound();
  return <PostEditor key={row.post.id} site={siteUrl} post={toEditable(row)} />;
}
