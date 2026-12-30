"use client";

import { Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { listMedia } from "@/lib/admin/actions";
import { Dialog } from "./Ui";
import { FileButton, uploadImage, type Uploaded } from "./upload";

/** Upload a new image or take one that is already in the library. */
export function MediaPicker({ title, onPick, onClose }: { title: string; onPick: (image: Uploaded) => void; onClose: () => void }) {
  const [files, setFiles] = useState<(Uploaded & { usedIn?: string[] })[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let on = true;
    listMedia().then(
      (all) => on && setFiles(all),
      () => on && (setFiles([]), setError("The library didn't load. Check the connection.")),
    );
    return () => void (on = false);
  }, []);

  const upload = async (file: File) => {
    setBusy(true);
    setError("");
    try {
      onPick(await uploadImage(file));
    } catch (e) {
      setError(e instanceof Error ? e.message : "The image was not uploaded.");
      setBusy(false);
    }
  };

  return (
    <Dialog title={title} wide onClose={onClose}>
      <div className="flex flex-wrap items-center gap-12">
        <FileButton autoFocus look="primary" busy={busy} onFiles={([f]) => void upload(f)}>
          {!busy && <Upload size={18} aria-hidden="true" />}
          {busy ? "Uploading" : "Upload a new image"}
        </FileButton>
        <p className="text-adm-muted body-2xs">JPEG, PNG, WebP or AVIF</p>
      </div>
      <p role="alert" className="text-adm-danger body-xs empty:hidden">{error}</p>
      {!files && <div className="adm-skeleton h-180" />}
      {files && files.length > 0 && (
        <ul className="grid max-h-[50dvh] grid-cols-2 gap-12 overflow-y-auto p-4 md:grid-cols-4">
          {files.map((f, i) => (
            <li key={f.id}>
              <button type="button" onClick={() => onPick(f)} aria-label={`Use image ${i + 1}, ${f.width} by ${f.height}${f.usedIn?.length ? `, used in «${f.usedIn.join("», «")}»` : ""}`} className="group block w-full rounded-md focus-visible:outline-none">
                {/* eslint-disable-next-line @next/next/no-img-element -- admin only */}
                <img src={f.url} alt="" loading="lazy" className="aspect-post-cover w-full rounded-md bg-adm-panel object-cover group-hover:outline-2 group-hover:outline-offset-2 group-hover:outline-adm-accent group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-adm-accent" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  );
}
