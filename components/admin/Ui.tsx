"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { AdminButton, IconButton } from "./fields";

/** When the focused element is gone, the keyboard goes on from the page's title instead of the top of the document. */
function focusTitle() {
  // Pages that were left stay in the document, hidden
  const title = [...document.querySelectorAll("h1")].find((h) => h.checkVisibility());
  if (!title) return;
  title.tabIndex = -1;
  title.focus({ preventScroll: true });
}

/** After an action that disables or removes the button that was pressed. The browser drops its focus a moment later. */
export const rescueFocus = () => void setTimeout(() => document.activeElement === document.body && focusTitle(), 100);

/**
 * A modal window on the native <dialog>: focus stays inside, Esc and a click outside close it, then focus returns to where it was.
 * `full` = the whole window below 1024px. An AdminButton or Input with `autoFocus` gets the focus first.
 */
export function Dialog({ title, onClose, wide, full, children }: { title: string; onClose: () => void; wide?: boolean; full?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { dock } = useUi();
  // A layout effect: its cleanup runs while the dialog is still in the document
  useLayoutEffect(() => {
    const d = ref.current;
    if (!d) return;
    const opener = document.activeElement;
    d.showModal();
    // React focuses `autoFocus` before the dialog is open, when it can't be focused yet
    d.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    const undock = dock(d);
    return () => {
      undock();
      // Also when the page is only hidden: an open modal would keep the next page blocked
      d.close();
      if (opener instanceof HTMLElement && opener !== document.body && opener.isConnected) opener.focus();
      else focusTitle();
      rescueFocus();
    };
  }, [dock]);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        // A file dialog inside sends its own «cancel» up here
        if (e.target !== ref.current) return;
        e.preventDefault();
        onClose();
      }}
      // The browser may close it by itself: on a second Esc, or when the page is hidden
      onClose={() => !ref.current?.open && onClose()}
      onMouseDown={(e) => e.target === ref.current && onClose()}
      className={cn(
        "w-full bg-bg-page text-text-primary",
        full
          ? cn("max-lg:h-dvh max-lg:max-h-none max-lg:max-w-none lg:m-auto lg:rounded-lg lg:shadow-adm-float", wide ? "lg:max-w-adm-picker" : "lg:max-w-adm-dialog")
          : cn("m-auto max-w-[calc(100vw-32px)] rounded-lg shadow-adm-float", wide ? "md:max-w-adm-picker" : "md:max-w-adm-dialog"),
      )}
    >
      <div className="flex flex-col gap-20 p-24">
        <div className={cn("flex items-start justify-between gap-16", full && "max-lg:sticky max-lg:top-0 max-lg:z-10 max-lg:-mx-24 max-lg:-mt-24 max-lg:bg-bg-page max-lg:px-24 max-lg:pt-24 max-lg:pb-12")}>
          <h2 className="heading-h6">{title}</h2>
          <IconButton label="Close" onClick={onClose} className="-my-8 -mr-8">
            <X size={18} aria-hidden="true" />
          </IconButton>
        </div>
        {children}
      </div>
    </dialog>
  );
}

type Question = { title: string; text: string; action: string; danger?: boolean };
type Toast = { id: number; text: string; bad?: boolean; link?: { href: string; label: string } };
type Ui = {
  confirm: (q: Question) => Promise<boolean>;
  toast: (t: Omit<Toast, "id">) => void;
  /** For Dialog: takes the messages in while it is open */
  dock: (dialog: HTMLElement) => () => void;
};

const Context = createContext<Ui | null>(null);

export function useUi() {
  const ui = useContext(Context);
  if (!ui) throw new Error("useUi needs AdminUi above it");
  return ui;
}

/** Questions and short messages for every admin page. */
export function AdminUi({ children }: { children: ReactNode }) {
  const [question, setQuestion] = useState<(Question & { answer: (yes: boolean) => void }) | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const next = useRef(0);
  const home = useRef<HTMLElement>(null);
  const box = useRef<HTMLElement>(null);
  const dialogs = useRef<HTMLElement[]>([]);

  /** Shows the messages above everything. Again after each move: a popover closes when it is moved. */
  const raise = useCallback(() => {
    const b = box.current;
    if (!b?.isConnected) return;
    if (b.matches(":popover-open")) b.hidePopover();
    b.showPopover();
  }, []);

  // An open modal makes everything outside it inert, popovers too, so the messages live inside the topmost dialog.
  // The node itself is moved: screen readers follow a live region only if it was there before its text.
  const dock = useCallback(
    (dialog: HTMLElement) => {
      const place = () => {
        const b = box.current;
        if (b) (dialogs.current.at(-1) ?? home.current)?.append(b);
        raise();
      };
      dialogs.current = [...dialogs.current, dialog];
      place();
      return () => {
        dialogs.current = dialogs.current.filter((d) => d !== dialog);
        place();
      };
    },
    [raise],
  );
  useLayoutEffect(() => {
    if (toasts.length) raise();
  }, [toasts, raise]);

  const confirm = useCallback((q: Question) => new Promise<boolean>((answer) => setQuestion({ ...q, answer })), []);
  const drop = (id: number) => setToasts((all) => all.filter((t) => t.id !== id));
  const toast = useCallback((t: Omit<Toast, "id">) => {
    const id = next.current++;
    setToasts((all) => [...all.slice(-2), { ...t, id }]);
    // Errors stay until they are closed
    if (!t.bad) setTimeout(() => setToasts((all) => all.filter((x) => x.id !== id)), t.link ? 10000 : 5000);
  }, []);
  const [ui] = useState<Ui>(() => ({ confirm, toast, dock }));
  const reply = (yes: boolean) => {
    question?.answer(yes);
    setQuestion(null);
  };

  const list = (bad: boolean) =>
    toasts
      .filter((t) => !!t.bad === bad)
      .map((t) => (
        <div key={t.id} className="adm-toast pointer-events-auto mt-8 flex max-w-full items-center gap-12 rounded-md bg-bg-inverse py-4 pr-4 pl-16 text-text-inverse shadow-adm-float body-xs">
          {t.bad && <span aria-hidden="true" className="size-8 shrink-0 rounded-full bg-adm-danger" />}
          <span className="min-w-0 wrap-anywhere">{t.text}</span>
          {t.link && (
            <a href={t.link.href} target="_blank" className="shrink-0 underline label-s">
              {t.link.label}
            </a>
          )}
          <IconButton label="Close the message" look="inverse" onClick={() => drop(t.id)}>
            <X size={16} aria-hidden="true" />
          </IconButton>
        </div>
      ));

  return (
    <Context value={ui}>
      {children}
      {question && (
        <Dialog title={question.title} onClose={() => reply(false)}>
          <p className="wrap-anywhere text-adm-muted body-xs">{question.text}</p>
          <div className="flex flex-wrap justify-end gap-8">
            <AdminButton autoFocus onClick={() => reply(false)}>Cancel</AdminButton>
            <AdminButton look={question.danger ? "danger" : "primary"} onClick={() => reply(true)}>{question.action}</AdminButton>
          </div>
        </Dialog>
      )}
      {/* The refs keep their nodes while Next hides the page: a dialog may still have to give the box back */}
      <div ref={(n) => { if (n) home.current = n; }}>
        <div
          ref={(n) => { if (n) box.current = n; }}
          popover="manual"
          className="pointer-events-none fixed inset-x-16 top-auto bottom-24 flex h-auto w-auto flex-col items-center overflow-visible bg-transparent"
        >
          <div role="status" aria-atomic="false" className="flex max-w-full flex-col items-center">{list(false)}</div>
          <div role="alert" aria-atomic="false" className="flex max-w-full flex-col items-center">{list(true)}</div>
        </div>
      </div>
    </Context>
  );
}

/**
 * Next keeps a page that was left in memory with its old data and runs effects again when it is shown.
 * Loads the data anew then, and keeps the keyboard on the page when the focused row was deleted (`count` got smaller).
 */
export function KeepFresh({ count }: { count: number }) {
  const router = useRouter();
  const seen = useRef(false);
  const last = useRef(count);
  useEffect(() => {
    if (seen.current) router.refresh();
    seen.current = true;
  }, [router]);
  useEffect(() => {
    if (count < last.current) rescueFocus();
    last.current = count;
  }, [count]);
  return null;
}
