"use client";

import { useRef, type ReactNode } from "react";
import { AdminButton, type Look } from "./fields";

export type Uploaded = { id: string; url: string; width: number; height: number };

const MAX = 4 * 1024 * 1024;

/** Photos over 4 MB are scaled down in the browser first (the server accepts up to 4 MB). */
async function shrink(file: File): Promise<Blob> {
  if (file.size <= MAX) return file;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 2560 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b ?? file), "image/webp", 0.9));
}

export async function uploadImage(file: File): Promise<Uploaded> {
  let body: Blob;
  try {
    body = await shrink(file);
  } catch {
    throw new Error("This file is not a JPEG, PNG, WebP or AVIF image.");
  }
  const res = await fetch("/api/admin/media", { method: "POST", headers: { "Content-Type": "application/octet-stream" }, body }).catch(() => {
    throw new Error("The image was not uploaded. Check the connection and try again.");
  });
  const data = (await res.json().catch(() => ({}))) as Uploaded & { error?: string };
  if (!res.ok) throw new Error(data.error ?? "The image was not uploaded. Try again.");
  return data;
}

/** A button that opens the file dialog. */
export function FileButton({ onFiles, multiple, children, ...props }: { onFiles: (files: File[]) => void; multiple?: boolean; autoFocus?: boolean; look?: Look; busy?: boolean; children: ReactNode }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <AdminButton {...props} onClick={() => input.current?.click()}>{children}</AdminButton>
      <input
        ref={input}
        type="file"
        hidden
        multiple={multiple}
        accept="image/jpeg,image/png,image/webp,image/avif"
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = "";
          if (files.length) onFiles(files);
        }}
      />
    </>
  );
}
