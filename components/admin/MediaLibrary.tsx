"use client";

import { Trash2, Upload } from "lucide-react";
import { unstable_rethrow, useRouter } from "next/navigation";
import { useState, useTransition, type DragEvent } from "react";
import { deleteMedia } from "@/lib/admin/actions";
import { cn } from "@/lib/cn";
import { AdminButton } from "./fields";
import { Dialog, useUi } from "./Ui";
import { FileButton, uploadImage, type Uploaded } from "./upload";

type File_ = Uploaded & { size: number; usedIn: string[] };

export function MediaLibrary({ files }: { files: File_[] }) {
  const router = useRouter();
  const { confirm, toast } = useUi();
  const [left, setLeft] = useState(0);
  const [over, setOver] = useState(false);
  const [open, setOpen] = useState<File_ | null>(null);
  const [pending, start] = useTransition();

  const add = async (list: File[]) => {
    let done = 0;
    setLeft(list.length);
    for (const file of list) {
      try {
        await uploadImage(file);
        done++;
      } catch (e) {
        toast({ bad: true, text: `${file.name}: ${e instanceof Error ? e.message : "not uploaded."}` });
      }
      setLeft((n) => n - 1);
    }
    if (done) {
      toast({ text: done === 1 ? "Image uploaded." : `${done} images uploaded.` });
      start(() => router.refresh());
    }
  };
  const remove = async (f: File_) => {
    if (!(await confirm({ title: "Delete this image?", text: "It will be deleted for good.", action: "Delete image", danger: true }))) return;
    start(async () => {
      try {
        const result = await deleteMedia(f.id);
        if (!result.ok) return toast({ bad: true, text: result.error });
        setOpen(null);
        toast({ text: "Image deleted." });
      } catch (e) {
        unstable_rethrow(e);
        toast({ bad: true, text: "The image was not deleted. Check the connection and try again." });
      }
    });
  };
  const drag = (on: boolean) => (e: DragEvent) => {
    e.preventDefault();
    setOver(on);
  };

  return (
    <div
      onDragOver={drag(true)}
      onDragLeave={drag(false)}
      onDrop={(e) => {
        drag(false)(e);
        void add([...e.dataTransfer.files]);
      }}
      className={cn("flex min-h-svh flex-col gap-24 rounded-lg", over && "bg-adm-accent-soft outline-2 outline-offset-8 outline-adm-accent outline-dashed")}
    >
      <div className="flex min-h-40 items-center justify-between gap-16">
        <h1 className="heading-h5-large">Images</h1>
        <FileButton look="primary" multiple busy={left > 0} onFiles={(f) => void add(f)}>
          {left === 0 && <Upload size={18} aria-hidden="true" />}
          {left > 0 ? `Uploading, ${left} left` : "Upload images"}
        </FileButton>
      </div>
      {files.length === 0 ? (
        <div className="flex flex-col items-start gap-12 rounded-lg bg-adm-cream p-32 lg:p-56">
          <h2 className="heading-h5">No images yet</h2>
          <p className="max-w-adm-form body-xs">Drop files here or upload them. Images you add inside a post appear here too.</p>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-x-16 gap-y-28 md:grid-cols-3 lg:grid-cols-4">
          {files.map((f) => (
            <li key={f.id}>
              <button type="button" onClick={() => setOpen(f)} aria-label={`Image ${f.width} by ${f.height}, ${f.usedIn.length ? `used in «${f.usedIn.join("», «")}»` : "not used"}`} className="group flex w-full flex-col gap-8 rounded-md text-left focus-visible:outline-none">
                {/* eslint-disable-next-line @next/next/no-img-element -- admin only, no need to spend image optimization on it */}
                <img src={f.url} alt="" width={f.width} height={f.height} loading="lazy" className="aspect-post-cover w-full rounded-md bg-adm-panel object-cover group-hover:outline-2 group-hover:outline-offset-2 group-hover:outline-adm-accent group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-adm-accent" />
                <span className="line-clamp-1 wrap-anywhere text-adm-muted body-2xs">{f.usedIn.length ? `In «${f.usedIn[0]}»${f.usedIn.length > 1 ? ` and ${f.usedIn.length - 1} more` : ""}` : "Not used"}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {open && (
        <Dialog title="Image" wide onClose={() => setOpen(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element -- admin only */}
          <img src={open.url} alt="" width={open.width} height={open.height} className="max-h-[60dvh] w-full rounded-md bg-adm-panel object-contain" />
          <div className="flex flex-col items-start gap-8 md:flex-row md:items-center md:gap-16">
            <p className="min-w-0 flex-1 wrap-anywhere text-adm-muted body-xs">
              {open.width} × {open.height}, {Math.round(open.size / 1024)} KB.{" "}
              {open.usedIn.length ? `Used in «${open.usedIn.join("», «")}». Remove it from there to delete it.` : "Not used in any post."}
            </p>
            <AdminButton look="dangerQuiet" disabled={open.usedIn.length > 0} busy={pending} onClick={() => void remove(open)} className="max-md:-ml-14 md:-mr-14">
              <Trash2 size={16} aria-hidden="true" />
              Delete image
            </AdminButton>
          </div>
        </Dialog>
      )}
    </div>
  );
}
