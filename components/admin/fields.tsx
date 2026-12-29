import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

const control = "w-full rounded-md border border-border-strong bg-bg-page px-14 py-12 text-text-primary body-base disabled:text-text-secondary";

/** Label above, hint below; the label wraps the control, so clicking it focuses the field. */
export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="flex w-full flex-col items-stretch gap-8">
      <span className="text-text-secondary mono-label">{label}</span>
      {children}
      {hint && <span className="text-text-secondary body-2xs">{hint}</span>}
    </label>
  );
}

export const Input = ({ className, ...props }: ComponentProps<"input">) => <input {...props} className={cn(control, className)} />;
export const Textarea = ({ className, ...props }: ComponentProps<"textarea">) => (
  <textarea rows={3} {...props} className={cn(control, "resize-y", className)} />
);
