import { notFound } from "next/navigation";
import { ArticlePage } from "@/components/blog/ArticlePage";
import { adminPost } from "@/lib/admin/queries";
import { toPost } from "@/lib/blog/queries";

export const instant = false;

/** The last saved version, exactly as the site would show it. Only for signed-in admins. */
export default async function PreviewPage({ params }: PageProps<"/admin/preview/[id]">) {
  const row = await adminPost((await params).id);
  if (!row) notFound();
  return <ArticlePage post={toPost(row)} />;
}
