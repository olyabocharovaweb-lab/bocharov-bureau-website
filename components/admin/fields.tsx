"use client";

import { LoaderCircle } from "lucide-react";
import { createContext, useContext, useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/cn";

const control =
  "w-full rounded-md border border-adm-control bg-bg-page pr-12 text-text-primary disabled:border-border-default disabled:bg-adm-panel disabled:text-adm-muted";
/** Under 16px iOS zooms into the field, so the small size starts where the desktop layout does. */
const text = "body-base lg:body-xs";

/** What a Field passes to the control inside it */
const FieldContext = createContext<Pick<ComponentProps<"input">, "id" | "aria-describedby" | "aria-invalid"> | null>(null);

/** Label above, hint below. For one `Input` or `Textarea`: the label, hint and error are linked to it. */
export function Field({ label, hint, aside, error, children }: { label: string; hint?: ReactNode; aside?: ReactNode; error?: string; children: ReactNode }) {
  const id = useId();
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`, aside && `${id}-aside`].filter(Boolean).join(" ");
  return (
    <div className="flex w-full flex-col items-stretch gap-6">
      <div className="flex items-baseline justify-between gap-12">
        <label htmlFor={id} className="text-text-primary label-s">{label}</label>
        {aside && <span id={`${id}-aside`} className="text-adm-muted body-2xs">{aside}</span>}
      </div>
      <FieldContext value={{ id, "aria-describedby": describedBy || undefined, "aria-invalid": error ? true : undefined }}>{children}</FieldContext>
      <p id={`${id}-error`} role="alert" className="text-adm-danger body-xs empty:hidden">{error}</p>
      {hint && <p id={`${id}-hint`} className="wrap-anywhere text-adm-muted body-2xs">{hint}</p>}
    </div>
  );
}

/** `big` = large text, for the sign-in code */
export function Input({ className, big, ...props }: ComponentProps<"input"> & { big?: boolean }) {
  const field = useContext(FieldContext);
  return (
    <input
      {...field}
      {...props}
      data-autofocus={props.autoFocus || undefined}
      className={cn(control, "h-40", big ? "heading-h5" : text, !className?.includes("pl-") && "pl-12", className)}
    />
  );
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  const field = useContext(FieldContext);
  return <textarea rows={3} {...field} {...props} data-autofocus={props.autoFocus || undefined} className={cn(control, text, "resize-y py-10 pl-12", className)} />;
}

const greyed = "disabled:bg-adm-hover disabled:text-adm-muted";
const faded = "disabled:opacity-50";
const looks = {
  primary: `bg-adm-accent text-text-inverse not-disabled:hover:bg-adm-accent-hover ${greyed}`,
  secondary: `border border-border-strong bg-bg-page text-text-primary not-disabled:hover:bg-adm-hover ${faded}`,
  quiet: `text-text-primary not-disabled:hover:bg-adm-hover ${faded}`,
  muted: `text-adm-muted not-disabled:hover:bg-adm-hover ${faded}`,
  /** On black surfaces */
  inverse: `text-text-inverse not-disabled:hover:bg-adm-inverse-hover ${faded}`,
  danger: `bg-adm-danger text-text-inverse not-disabled:hover:bg-adm-danger-hover ${greyed}`,
  dangerQuiet: `text-adm-danger not-disabled:hover:bg-adm-danger-soft ${faded}`,
};
export type Look = keyof typeof looks;

/** `icon` = a 40 × 40 square with an icon only */
export const buttonClass = (look: Look = "secondary", className?: string, icon = false) =>
  cn("h-40 shrink-0 items-center justify-center gap-8 whitespace-nowrap rounded-md transition-colors duration-120 label-s", icon ? "w-40" : "px-14", !className?.includes("hidden") && "inline-flex", looks[look], className);

/** A busy button ignores clicks but isn't `disabled`: that would drop the keyboard focus. */
export function AdminButton({ look, busy, className, children, onClick, type = "button", ...props }: ComponentProps<"button"> & { look?: Look; busy?: boolean }) {
  return (
    <button
      {...props}
      type={type}
      onClick={busy ? (e) => e.preventDefault() : onClick}
      aria-busy={busy || undefined}
      aria-disabled={busy || undefined}
      data-autofocus={props.autoFocus || undefined}
      className={buttonClass(look, className)}
    >
      {busy && <LoaderCircle size={16} aria-hidden="true" className="animate-spin" />}
      {children}
    </button>
  );
}

/** A square button with an icon only; `label` is read aloud and shown as the tooltip. */
export function IconButton({ label, look = "quiet", className, ...props }: ComponentProps<"button"> & { label: string; look?: Look }) {
  return <button type="button" title={label} aria-label={label} {...props} className={buttonClass(look, className, true)} />;
}

export function Status({ published }: { published: boolean }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-6 text-text-primary body-2xs">
      <span aria-hidden="true" className={cn("size-8 rounded-full", published ? "bg-adm-accent" : "bg-adm-draft")} />
      {published ? "Published" : "Draft"}
    </span>
  );
}
