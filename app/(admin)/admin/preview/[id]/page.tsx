import { notFound } from "next/navigation";
import { ArticlePage } from "@/components/blog/ArticlePage";
import { adminPost } from "@/lib/admin/queries";
import { toPost } from "@/lib/blog/queries";

export const instant = false;

/** The last saved version, exactly as the site would show it. Only for signed-in admins. */
export default async function PreviewPage({ params }: PageProps<"/admin/preview/[id]">) {
  const row = await adminPost((await params).id);
  if (!row) notFound();
  return (
    <>
      {/* Below 1024 the site's header is fixed at the top of the window: the bar goes under it, the page keeps its place */}
      <div className="max-lg:-mb-nav-mobile max-lg:pt-nav-mobile">
        <p className="bg-adm-accent-soft px-20 py-8 text-center text-text-primary body-2xs">Preview: only admins can see this.</p>
      </div>
      <ArticlePage post={toPost(row)} />
    </>
  );
}
