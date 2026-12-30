"use client";

import { ArrowUpRight, Image as ImageIcon, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { deletePost } from "@/lib/admin/actions";
import { cn } from "@/lib/cn";
import { buttonClass, IconButton, Input, Status } from "./fields";
import { NewPost } from "./NewPost";
import { rescueFocus, useUi } from "./Ui";

type Row = { id: string; title: string; slug: string; excerpt: string; cover: string | null; published: boolean; date: string };

const filters = [
  { label: "All", test: () => true },
  { label: "Drafts", test: (p: Row) => !p.published },
  { label: "Published", test: (p: Row) => p.published },
];

export function PostList({ posts }: { posts: Row[] }) {
  const [filter, setFilter] = useState(0);
  const [query, setQuery] = useState("");
  const [pending, start] = useTransition();
  const { confirm, toast } = useUi();
  // The focused row is gone after a deletion
  const removing = useRef(false);
  useEffect(() => {
    if (pending || !removing.current) return;
    removing.current = false;
    rescueFocus();
  }, [pending]);

  if (posts.length === 0) {
    return (
      <div className="flex flex-col items-start gap-16 rounded-lg bg-adm-cream p-32 lg:p-56">
        <h2 className="heading-h5">Write the first post</h2>
        <p className="max-w-adm-form body-xs">It stays a draft that only admins can see until you publish it.</p>
        <NewPost />
      </div>
    );
  }

  const q = query.trim().toLowerCase();
  const shown = posts.filter((p) => filters[filter].test(p) && (!q || `${p.title} ${p.excerpt}`.toLowerCase().includes(q)));
  const remove = async (p: Row) => {
    const text = `«${p.title}» will be deleted for good${p.published ? " and will disappear from the site" : ""}.`;
    if (!(await confirm({ title: "Delete this post?", text, action: "Delete post", danger: true }))) return;
    removing.current = true;
    start(async () => {
      try {
        await deletePost(p.id);
      } catch (e) {
        unstable_rethrow(e);
        toast({ bad: true, text: "The post was not deleted. Check the connection and try again." });
      }
    });
  };

  return (
    <div className="flex flex-col gap-16">
      <div className="flex flex-wrap items-center justify-between gap-12">
        <div role="group" aria-label="Show" className="flex gap-4">
          {filters.map((f, i) => (
            <button
              key={f.label}
              type="button"
              aria-pressed={filter === i}
              onClick={() => setFilter(i)}
              className={cn("h-40 rounded-md px-12 transition-colors duration-120 label-s", filter === i ? "bg-adm-hover" : "text-adm-muted hover:bg-adm-panel")}
            >
              {f.label} <span className="text-adm-muted">{posts.filter(f.test).length}</span>
            </button>
          ))}
        </div>
        <div className="relative w-full md:w-auto">
          <Search size={16} aria-hidden="true" className="pointer-events-none absolute top-12 left-12 text-adm-muted" />
          <Input type="search" aria-label="Search posts" placeholder="Search posts" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-40" />
        </div>
      </div>
      {shown.length === 0 && <p className="py-40 text-center text-adm-muted body-xs">{q ? `Nothing found for «${query.trim()}».` : "No posts here yet."}</p>}
      <ul className={cn("flex flex-col", pending && "opacity-50")}>
        {shown.map((p) => (
          <li key={p.id} className="adm-row relative -mx-12 flex items-center gap-16 rounded-md px-12 py-12 transition-colors duration-120 hover:bg-adm-panel">
            {p.cover ? (
              // eslint-disable-next-line @next/next/no-img-element -- admin only
              <img src={p.cover} alt="" loading="lazy" className="aspect-post-cover w-72 shrink-0 rounded-xs bg-adm-hover object-cover md:w-120" />
            ) : (
              <span className="flex aspect-post-cover w-72 shrink-0 items-center justify-center rounded-xs border border-border-default bg-adm-panel text-adm-control md:w-120">
                <ImageIcon size={20} aria-hidden="true" />
              </span>
            )}
            <div className="flex min-w-0 flex-1 flex-col gap-6">
              {/* The link covers the whole row; the buttons sit above it */}
              <Link href={`/admin/posts/${p.id}`} className="line-clamp-2 label-base after:absolute after:inset-0 after:rounded-md focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-adm-accent">
                {p.title}
              </Link>
              {p.excerpt && <p className="line-clamp-1 text-adm-muted body-xs">{p.excerpt}</p>}
              <div className="flex flex-wrap items-center gap-x-16 gap-y-4">
                <Status published={p.published} />
                <span className="text-adm-muted body-2xs">{p.date}</span>
              </div>
            </div>
            <div className="adm-row-actions relative flex shrink-0 transition-opacity duration-120">
              {p.published && (
                <a href={`/blog/${p.slug}`} target="_blank" title="View on the site" aria-label={`View «${p.title}» on the site`} className={buttonClass("muted", undefined, true)}>
                  <ArrowUpRight size={18} aria-hidden="true" />
                </a>
              )}
              <IconButton look="muted" label={`Delete «${p.title}»`} disabled={pending} onClick={() => void remove(p)} className="hover:text-adm-danger">
                <Trash2 size={18} aria-hidden="true" />
              </IconButton>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
