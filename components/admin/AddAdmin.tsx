"use client";

import { useActionState } from "react";
import { Button } from "@/components/ds/Button";
import { addAdmin } from "@/lib/admin/actions";
import { Field, Input } from "./fields";

export function AddAdmin() {
  const [state, action, pending] = useActionState(addAdmin, null);
  return (
    <form action={action} className="flex w-full max-w-page-lede flex-col items-start gap-16">
      <Field label="Give access to" hint="They sign in with a code sent to this address and can do everything you can.">
        <Input type="email" name="email" required />
      </Field>
      <Button type="submit" label={pending ? "One moment…" : "Add admin"} disabled={pending} />
      <p role="status" className="text-text-primary body-s">{state && (state.ok ? "Added." : state.error)}</p>
    </form>
  );
}
