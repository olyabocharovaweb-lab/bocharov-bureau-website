"use client";

import { unstable_rethrow } from "next/navigation";
import { useActionState } from "react";
import { addAdmin, type ActionResult } from "@/lib/admin/actions";
import { AdminButton, Field, Input } from "./fields";

export function AddAdmin() {
  const [state, action, pending] = useActionState(
    async (last: ActionResult | null, form: FormData) => {
      const result = await addAdmin(last, form).catch((e): ActionResult => {
        unstable_rethrow(e);
        return { ok: false, error: "Not added. Check the connection and try again." };
      });
      return { ...result, email: String(form.get("email")).trim() };
    },
    null,
  );
  const error = state && !state.ok ? state.error : "";
  return (
    <form action={action} className="flex flex-col gap-8">
      <Field label="Add an admin" error={error} hint="No password needed: they sign in on /admin with a code sent to this address.">
        <span className="flex flex-col gap-8 md:flex-row">
          <Input type="email" name="email" placeholder="name@example.com" autoComplete="off" defaultValue={error && state?.email} required />
          <AdminButton type="submit" look="primary" busy={pending}>Add admin</AdminButton>
        </span>
      </Field>
      <p role="status" className="wrap-anywhere body-xs">{state?.ok && `${state.email} can sign in now.`}</p>
    </form>
  );
}
