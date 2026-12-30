"use client";

import { Trash2, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { slugify } from "@/lib/blog/content";
import type { EditablePost } from "./EditorData";
import { useDesktop } from "./EditorToolbar";
import { AdminButton, Field, IconButton, Input, Textarea } from "./fields";
import { Dialog } from "./Ui";

type Props = {
  f: EditablePost;
  site: string;
  words: number;
  /** Opened to change the address: the focus goes there */
  atAddress: boolean;
  set: (patch: Partial<EditablePost>) => void;
  onAddress: (slug: string) => void;
  onAddressFocus: (on: boolean) => void;
  onUnpublish: () => void;
  onDelete: () => void;
  onClose: () => void;
};

/** A panel beside the text on a laptop, a window of its own on smaller screens. */
export function EditorSettings(props: Props) {
  const { atAddress, onClose } = props;
  const desktop = useDesktop();
  const panel = useRef<HTMLElement>(null);
  const opened = useRef(false);
  useEffect(() => {
    // Not again when the page was hidden and is shown again
    if (!opened.current && !atAddress) panel.current?.focus();
    opened.current = true;
  }, [atAddress]);

  if (!desktop) {
    return (
      <Dialog title="Post settings" full onClose={onClose}>
        <Fields {...props} />
      </Dialog>
    );
  }
  return (
    <aside
      ref={panel}
      tabIndex={-1}
      aria-label="Post settings"
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        e.preventDefault();
        onClose();
      }}
      className="sticky top-[var(--adm-top,56px)] flex h-[calc(100dvh-var(--adm-top,56px))] w-adm-settings shrink-0 flex-col gap-24 overflow-y-auto border-l border-border-default bg-bg-page p-20 outline-none"
    >
      <div className="flex items-center justify-between">
        <h2 className="heading-h6">Post settings</h2>
        <IconButton label="Close the settings" onClick={onClose}>
          <X size={18} aria-hidden="true" />
        </IconButton>
      </div>
      <Fields {...props} />
    </aside>
  );
}

function Fields({ f, site, words, atAddress, set, onAddress, onAddressFocus, onUnpublish, onDelete }: Props) {
  const published = f.status === "published";
  const address = slugify(f.slug);
  return (
    <>
      <Field label="Address" hint={published ? "To change it, unpublish the post first." : `${site}/blog/${address || "…"}`}>
        <Input
          autoFocus={atAddress}
          value={f.slug}
          maxLength={100}
          disabled={published}
          onFocus={() => onAddressFocus(true)}
          onBlur={() => onAddressFocus(false)}
          onChange={(e) => onAddress(e.target.value)}
        />
      </Field>
      <Field label="Publication date" hint="Leave empty to use the day you publish.">
        <Input type="date" value={f.date} max={new Date().toLocaleDateString("en-CA")} onChange={(e) => set({ date: e.target.value })} />
      </Field>
      <section className="flex flex-col gap-16 border-t border-border-default pt-24">
        <h3 className="label-base">In search results</h3>
        <div className="flex flex-col gap-4 rounded-md bg-adm-panel p-14">
          <span className="truncate text-adm-muted body-2xs">{`${site.replace(/^https?:\/\//, "")}/blog/${address || "…"}`}</span>
          <span className="line-clamp-2 text-adm-accent label-base">{f.seoTitle || f.title || "Title"}</span>
          <span className="line-clamp-3 text-adm-muted body-2xs">{f.seoDescription || f.excerpt || "The summary appears here."}</span>
        </div>
        <Field label="Search title" aside={`${f.seoTitle.length} of 60`} hint="Leave empty to use the title.">
          <Input value={f.seoTitle} maxLength={120} onChange={(e) => set({ seoTitle: e.target.value })} />
        </Field>
        <Field label="Search description" aside={`${f.seoDescription.length} of 160`} hint="Leave empty to use the summary.">
          <Textarea value={f.seoDescription} maxLength={320} onChange={(e) => set({ seoDescription: e.target.value })} />
        </Field>
      </section>
      <div className="flex flex-col items-start gap-8 border-t border-border-default pt-24">
        <p className="text-adm-muted body-2xs">{words === 1 ? "1 word" : `${words} words`}, about {Math.max(1, Math.round(words / 220))} min to read</p>
        {published && <AdminButton onClick={onUnpublish}>Unpublish</AdminButton>}
        <AdminButton look="dangerQuiet" onClick={onDelete} className="-ml-14">
          <Trash2 size={16} aria-hidden="true" />
          Delete post
        </AdminButton>
      </div>
    </>
  );
}
