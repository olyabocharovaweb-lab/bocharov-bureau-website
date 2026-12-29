import { AddAdmin } from "@/components/admin/AddAdmin";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { removeAdmin } from "@/lib/admin/actions";
import { adminUsers } from "@/lib/admin/queries";

export default async function AdminsPage() {
  const users = await adminUsers();
  return (
    <div className="flex flex-col gap-40">
      <h1 className="text-text-primary heading-h2">Admins</h1>
      <ul>
        {users.map((u) => (
          <li key={u.id} className="flex flex-wrap items-center justify-between gap-12 border-t border-border-default py-20">
            <span className="min-w-0 text-text-primary body-base">
              {u.email}
              {u.isMe && <span className="text-text-secondary"> · you</span>}
              {u.isOwner && <span className="text-text-secondary"> · owner</span>}
            </span>
            {!u.isMe && !u.isOwner && (
              <ConfirmButton label="Remove" question={`Remove ${u.email}? They will be signed out at once.`} action={removeAdmin.bind(null, u.id)} />
            )}
          </li>
        ))}
      </ul>
      <AddAdmin />
    </div>
  );
}
