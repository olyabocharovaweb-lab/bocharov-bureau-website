"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ds/Button";
import type { ActionResult } from "@/lib/admin/actions";

/** Asks before an irreversible action and shows its error next to the button. */
export function ConfirmButton({ label, question, action }: { label: string; question: string; action: () => Promise<ActionResult | void> }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const onClick = () => {
    if (!window.confirm(question)) return;
    start(async () => {
      const result = await action();
      setError(result && !result.ok ? result.error : "");
    });
  };
  return (
    <div className="flex items-center gap-12">
      <Button variant="Link" arrow={false} label={pending ? "One moment…" : label} disabled={pending} onClick={onClick} />
      {error && <p role="alert" className="text-text-primary body-2xs">{error}</p>}
    </div>
  );
}
