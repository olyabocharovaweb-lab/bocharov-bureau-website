import Link from "next/link";
import { SignOut } from "@/components/admin/SignOut";

/** Pages wait for the session and the database; loading.tsx is shown meanwhile. */
export const instant = false;

const links = [
  { label: "Posts", href: "/admin" },
  { label: "Images", href: "/admin/media" },
  { label: "Admins", href: "/admin/admins" },
];

/** Static frame of the signed-in pages. It shows no data: each page checks the session itself. */
export default function PanelLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="mx-auto w-full max-w-page px-20 pb-120 md:px-32 lg:px-40">
      <header className="flex w-full flex-wrap items-center justify-between gap-16 border-b border-border-default py-20">
        <nav aria-label="Admin">
          <ul className="flex flex-wrap items-center gap-24 label-m">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href}>{l.label}</Link>
              </li>
            ))}
            <li className="text-text-secondary">
              <Link href="/blog" target="_blank">Open the blog ↗</Link>
            </li>
          </ul>
        </nav>
        <SignOut />
      </header>
      <main className="pt-40">{children}</main>
    </div>
  );
}
