"use client";

import { Plus } from "lucide-react";
import { unstable_rethrow } from "next/navigation";
import { useFormStatus } from "react-dom";
import { createPost } from "@/lib/admin/actions";
import { AdminButton } from "./fields";
import { useUi } from "./Ui";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <AdminButton type="submit" look="primary" busy={pending}>
      {!pending && <Plus size={18} aria-hidden="true" />}
      New post
    </AdminButton>
  );
}

export function NewPost() {
  const { toast } = useUi();
  const create = async () => {
    try {
      await createPost();
    } catch (e) {
      unstable_rethrow(e); // the way to the editor
      toast({ bad: true, text: "The post was not created. Check the connection and try again." });
    }
  };
  return (
    <form action={create}>
      <Submit />
    </form>
  );
}
