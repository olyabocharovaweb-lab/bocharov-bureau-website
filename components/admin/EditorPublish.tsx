"use client";

import { CircleAlert, Info } from "lucide-react";
import { slugify, type ArticleDoc } from "@/lib/blog/content";
import type { EditablePost } from "./EditorData";
import { AdminButton } from "./fields";
import { Dialog } from "./Ui";

type Props = {
  f: EditablePost;
  content: ArticleDoc;
  words: number;
  site: string;
  busy: boolean;
  error?: string;
  /** Another post has this address */
  addressTaken: boolean;
  onPublish: () => void;
  onAddress: () => void;
  onClose: () => void;
};

const isText = (x: unknown) => typeof x === "string";

/** What is missing, what could be better, and the last question before the post goes to the site. */
export function EditorPublish({ f, content, words, site, busy, error, addressTaken, onPublish, onAddress, onClose }: Props) {
  const address = slugify(f.slug);
  const bare = content.content.filter((n) => n.type === "image" && !n.attrs.alt?.trim()).length;
  const noAddress = !!f.title.trim() && !address;
  const missing = [
    !f.title.trim() && "Add a title.",
    !words && "Write some text.",
    noAddress && "Set the address: the title has no Latin letters to make it from.",
    f.cover && !f.coverAlt.trim() && "Describe the cover image.",
  ].filter(isText);
  const tips = [
    !f.cover && "Without a cover the post shows a grey box in the list.",
    !f.excerpt.trim() && "A summary helps readers choose what to open.",
    bare > 0 && `${bare === 1 ? "An image in the text has" : `${bare} images in the text have`} no description. Click an image to add one.`,
  ].filter(isText);
  const ready = !missing.length;

  return (
    <Dialog title={ready ? "Publish this post?" : "Almost ready to publish"} onClose={onClose}>
      {!ready && (
        <ul className="flex flex-col gap-10 body-xs">
          {missing.map((m) => (
            <li key={m} className="flex items-start gap-10">
              <CircleAlert size={18} aria-hidden="true" className="shrink-0 text-adm-danger" />
              {m}
            </li>
          ))}
        </ul>
      )}
      {ready && !addressTaken && (
        <p className="wrap-anywhere body-xs">
          «{f.title}» will appear at {site.replace(/^https?:\/\//, "")}/blog/{address} right away.
        </p>
      )}
      {tips.length > 0 && (
        <ul className="flex flex-col gap-10 text-adm-muted body-xs">
          {tips.map((t) => (
            <li key={t} className="flex items-start gap-10">
              <Info size={18} aria-hidden="true" className="shrink-0" />
              {t}
            </li>
          ))}
        </ul>
      )}
      <p role="alert" className="rounded-md bg-adm-danger-soft px-12 py-10 text-adm-danger body-xs empty:hidden">{error}</p>
      <div className="flex flex-wrap justify-end gap-8">
        <AdminButton autoFocus={!ready && !noAddress} onClick={onClose}>{ready ? "Cancel" : "Back to the post"}</AdminButton>
        {ready && !addressTaken && <AdminButton autoFocus look="primary" busy={busy} onClick={onPublish}>Publish now</AdminButton>}
        {((ready && addressTaken) || noAddress) && <AdminButton autoFocus look="primary" onClick={onAddress}>{noAddress ? "Set the address" : "Change the address"}</AdminButton>}
      </div>
    </Dialog>
  );
}
