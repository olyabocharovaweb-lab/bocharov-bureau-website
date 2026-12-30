"use client";

import { ArrowUpRight, FileText, Image as ImageIcon, LogOut, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { buttonClass, IconButton } from "./fields";
import { useUi } from "./Ui";

const links = [
  { label: "Posts", href: "/admin", Icon: FileText },
  { label: "Images", href: "/admin/media", Icon: ImageIcon },
  { label: "Admins", href: "/admin/admins", Icon: Users },
];

const item = "flex h-40 items-center gap-10 rounded-md px-10 transition-colors duration-120 label-s";

/** Left column from 1024px; below that a bar on top with the same links. */
export function Sidebar() {
  const path = usePathname();
  const { toast } = useUi();
  const signOut = async () => {
    const res = await fetch("/api/auth/sign-out", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }).catch(() => null);
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full load drops the client cache
    if (res?.ok) window.location.assign("/admin/login");
    else toast({ bad: true, text: "Couldn't sign out. Check the connection and try again." });
  };
  return (
    <header className="flex shrink-0 flex-col gap-8 bg-adm-panel px-16 py-12 lg:sticky lg:top-0 lg:h-dvh lg:w-adm-sidebar lg:gap-24 lg:px-12 lg:py-20">
      <div className="flex items-center justify-between">
        <Link href="/admin" className="flex items-center gap-10 rounded-md label-m lg:px-10">
          {/* eslint-disable-next-line @next/next/no-img-element -- a small static SVG */}
          <img src="/icon.svg" alt="" width={28} height={28} />
          Bocharov Bureau
        </Link>
        <div className="-mr-8 flex lg:hidden">
          <a href="/blog" target="_blank" aria-label="View the blog" title="View the blog" className={buttonClass("quiet", undefined, true)}>
            <ArrowUpRight size={18} aria-hidden="true" />
          </a>
          <IconButton label="Sign out" onClick={signOut}>
            <LogOut size={18} aria-hidden="true" />
          </IconButton>
        </div>
      </div>
      <nav aria-label="Admin" className="lg:flex-1">
        <ul className="flex gap-4 lg:flex-col">
          {links.map(({ label, href, Icon }) => {
            const active = path === href;
            return (
              <li key={href}>
                <Link href={href} aria-current={active ? "page" : undefined} className={cn(item, active ? "bg-bg-page text-adm-accent" : "hover:bg-adm-hover")}>
                  <Icon size={18} aria-hidden="true" />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="hidden flex-col gap-4 lg:flex">
        <a href="/blog" target="_blank" className={cn(item, "hover:bg-adm-hover")}>
          <ArrowUpRight size={18} aria-hidden="true" />
          View the blog
        </a>
        <button type="button" onClick={signOut} className={cn(item, "hover:bg-adm-hover")}>
          <LogOut size={18} aria-hidden="true" />
          Sign out
        </button>
      </div>
    </header>
  );
}
