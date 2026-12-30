"use client";

import { unstable_rethrow } from "next/navigation";
import { useTransition } from "react";
import { removeAdmin } from "@/lib/admin/actions";
import { AdminButton } from "./fields";
import { useUi } from "./Ui";

export function RemoveAdmin({ id, email }: { id: string; email: string }) {
  const [pending, start] = useTransition();
  const { confirm, toast } = useUi();
  const onClick = async () => {
    if (!(await confirm({ title: "Remove this admin?", text: `${email} will be signed out at once. Their posts stay.`, action: "Remove admin", danger: true }))) return;
    start(async () => {
      try {
        const result = await removeAdmin(id);
        toast(result.ok ? { text: `${email} removed.` } : { bad: true, text: result.error });
      } catch (e) {
        unstable_rethrow(e);
        toast({ bad: true, text: `${email} was not removed. Check the connection and try again.` });
      }
    });
  };
  return (
    <AdminButton look="dangerQuiet" busy={pending} aria-label={`Remove ${email}`} onClick={() => void onClick()} className="-mr-14">
      Remove
    </AdminButton>
  );
}
