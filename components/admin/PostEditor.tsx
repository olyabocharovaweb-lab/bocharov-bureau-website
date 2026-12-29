"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ds/Button";
import { Tag } from "@/components/ds/Tag";
import { deletePost, savePost, type PostInput } from "@/lib/admin/actions";
import { slugify, type ArticleDoc } from "@/lib/blog/content";
import { ConfirmButton } from "./ConfirmButton";
import { Field, Input, Textarea } from "./fields";
import { RichText } from "./RichText";
import { uploadImage, type Uploaded } from "./upload";

export type EditablePost = {
  id: string;
  version: number;
  status: "draft" | "published";
  title: string;
  slug: string;
  excerpt: string;
  content: ArticleDoc;
  cover: Uploaded | null;
  coverAlt: string;
  seoTitle: string;
  seoDescription: string;
  date: string;
};

export function PostEditor({ post }: { post: EditablePost }) {
  const [f, setF] = useState(post);
  const [slugTouched, setSlugTouched] = useState(!!post.slug);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const content = useRef<unknown>(post.content);
  /** Counts edits, so typing during a save isn't marked as saved. */
  const edits = useRef(0);

  const touch = () => {
    edits.current++;
    setDirty(true);
  };
  const set = (patch: Partial<EditablePost>) => {
    setF((prev) => ({ ...prev, ...patch }));
    touch();
  };
  const published = f.status === "published";

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const save = async (intent: PostInput["intent"]): Promise<boolean> => {
    if (busy) return false;
    setBusy(true);
    setMessage("");
    const at = edits.current;
    try {
      const { id, version, title, slug, excerpt, cover, coverAlt, seoTitle, seoDescription, date } = f;
      const result = await savePost(
        // A draft may be saved before it has a title or an address.
        { id, version, title: title || (published ? "" : "Untitled"), slug: slug || `draft-${id.slice(0, 8)}`, excerpt, coverId: cover?.id ?? null, coverAlt, seoTitle, seoDescription, date, intent },
        // Plain objects: the editor's own have no prototype, and Server Actions refuse those.
        JSON.parse(JSON.stringify(content.current)),
      );
      if (!result.ok) {
        setMessage(result.error);
        return false;
      }
      setF((prev) => ({ ...prev, version: result.version, status: result.status, date: result.date }));
      if (edits.current === at) setDirty(false);
      setMessage(intent === "publish" ? "Published." : intent === "unpublish" ? "Back to drafts." : "Saved.");
      return true;
    } catch {
      setMessage("Not saved. Check the connection and try again: your text is still here.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const publish = () => {
    if (!f.title.trim()) return setMessage("Add a title.");
    void save("publish");
  };

  const preview = async () => {
    // Opened right on the click, otherwise the browser blocks it as a pop-up.
    const tab = window.open("", "_blank");
    if (dirty && !(published ? window.confirm("The preview shows the saved version. Save to the live post now?") && (await save("save")) : await save("save"))) return tab?.close();
    if (tab) tab.location.href = `/admin/preview/${f.id}`;
  };

  const onCover = async (file: File | undefined) => {
    if (!file) return;
    setMessage("Uploading the cover…");
    try {
      const cover = await uploadImage(file);
      set({ cover });
      setMessage("");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "The cover was not uploaded.");
    }
  };

  return (
    <div className="flex flex-col gap-32">
      <div className="flex flex-wrap items-center justify-between gap-16">
        <div className="flex items-center gap-12">
          <h1 className="text-text-primary heading-h5">{published ? "Edit post" : "Edit draft"}</h1>
          <Tag label={published ? "Published" : "Draft"} />
        </div>
        <div className="flex flex-wrap items-center gap-10">
          <Button variant="Secondary" label="Preview" disabled={busy} onClick={() => void preview()} />
          {published ? (
            <>
              <Button variant="Secondary" label="Unpublish" disabled={busy} onClick={() => window.confirm("Remove this post from the site? It stays here as a draft.") && void save("unpublish")} />
              <Button label={busy ? "Saving…" : "Update live post"} disabled={busy} onClick={() => void save("save")} />
            </>
          ) : (
            <>
              <Button variant="Secondary" label={busy ? "Saving…" : "Save draft"} disabled={busy} onClick={() => void save("save")} />
              <Button label="Publish" disabled={busy} onClick={publish} />
            </>
          )}
        </div>
      </div>
      <p role="status" className="text-text-primary body-s">{message || (dirty ? "Unsaved changes." : "All changes saved.")}</p>

      <div className="grid grid-cols-1 items-start gap-40 lg:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-24 lg:col-span-2">
          <Field label="Title">
            <Input
              value={f.title}
              maxLength={200}
              onChange={(e) => set({ title: e.target.value, ...(slugTouched ? {} : { slug: slugify(e.target.value) }) })}
            />
          </Field>
          <Field label="Summary" hint="Shown under the title and in the list of posts.">
            <Textarea value={f.excerpt} maxLength={400} onChange={(e) => set({ excerpt: e.target.value })} />
          </Field>
          <RichText
            initial={post.content}
            onError={setMessage}
            onChange={(doc) => {
              content.current = doc;
              touch();
            }}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-24">
          <Field label="Address" hint={published ? "Unpublish the post to change it." : `/blog/${f.slug || "…"}`}>
            <Input
              value={f.slug}
              maxLength={100}
              disabled={published}
              onChange={(e) => {
                setSlugTouched(true);
                set({ slug: e.target.value.toLowerCase().replace(/\s+/g, "-") });
              }}
            />
          </Field>
          <Field label="Publication date" hint="Empty = the day you publish.">
            <Input type="date" value={f.date} onChange={(e) => set({ date: e.target.value })} />
          </Field>
          <Field label="Cover" hint="JPEG, PNG, WebP or AVIF. Cropped to 3:2 in the list.">
            <Input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={(e) => {
                void onCover(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </Field>
          {f.cover && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element -- admin only */}
              <img src={f.cover.url} alt="" width={f.cover.width} height={f.cover.height} className="aspect-post-cover w-full rounded-sm object-cover" />
              <Field label="Cover description" hint="For people who can't see the image, and for search.">
                <Input value={f.coverAlt} maxLength={300} onChange={(e) => set({ coverAlt: e.target.value })} />
              </Field>
              <div>
                <Button variant="Link" arrow={false} label="Remove cover" onClick={() => set({ cover: null, coverAlt: "" })} />
              </div>
            </>
          )}
          <Field label="Search title" hint={`Empty = the post title. ${f.seoTitle.length} / 60 recommended.`}>
            <Input value={f.seoTitle} maxLength={120} onChange={(e) => set({ seoTitle: e.target.value })} />
          </Field>
          <Field label="Search description" hint={`Empty = the summary. ${f.seoDescription.length} / 160 recommended.`}>
            <Textarea value={f.seoDescription} maxLength={320} onChange={(e) => set({ seoDescription: e.target.value })} />
          </Field>
          <ConfirmButton
            label="Delete post"
            question="Delete this post? This can't be undone."
            action={() => {
              setDirty(false);
              return deletePost(f.id);
            }}
          />
        </div>
      </div>
    </div>
  );
}
