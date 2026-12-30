import type { Metadata } from "next";
import { AddAdmin } from "@/components/admin/AddAdmin";
import { RemoveAdmin } from "@/components/admin/RemoveAdmin";
import { KeepFresh } from "@/components/admin/Ui";
import { formatDate } from "@/content/blog";
import { adminUsers } from "@/lib/admin/queries";

export const metadata: Metadata = { title: "Admins | Admin" };

export default async function AdminsPage() {
  const users = await adminUsers();
  return (
    <div className="flex max-w-article flex-col gap-32">
      <div className="flex flex-col gap-8">
        <div className="flex min-h-40 items-center">
          <h1 className="heading-h5-large">Admins</h1>
        </div>
        <p className="text-adm-muted body-xs">Everyone here can write, publish and delete posts, and manage other admins.</p>
      </div>
      <KeepFresh count={users.length} />
      <AddAdmin />
      <ul className="flex flex-col">
        {users.map((u) => (
          <li key={u.id} className="flex min-h-72 items-center gap-12 border-t border-border-default py-12">
            <span aria-hidden="true" className="flex size-40 shrink-0 items-center justify-center rounded-full bg-adm-cream uppercase label-m">
              {u.email[0]}
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-4">
              <span className="wrap-anywhere label-m">{u.email}</span>
              <span className="text-adm-muted body-2xs">
                {u.isOwner ? "Owner, can't be removed here" : `Added ${formatDate(u.createdAt)}`}
                {u.isMe && " (you)"}
              </span>
            </div>
            {!u.isMe && !u.isOwner && <RemoveAdmin id={u.id} email={u.email} />}
          </li>
        ))}
      </ul>
    </div>
  );
}
