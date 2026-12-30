import type { Metadata } from "next";
import { MediaLibrary } from "@/components/admin/MediaLibrary";
import { KeepFresh } from "@/components/admin/Ui";
import { adminMedia } from "@/lib/admin/queries";

export const metadata: Metadata = { title: "Images | Admin" };

export default async function MediaPage() {
  const files = await adminMedia();
  return (
    <>
      <KeepFresh count={files.length} />
      <MediaLibrary files={files.map(({ id, url, width, height, size, usedIn }) => ({ id, url, width, height, size, usedIn }))} />
    </>
  );
}
