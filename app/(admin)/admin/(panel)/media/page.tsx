import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { deleteMedia } from "@/lib/admin/actions";
import { adminMedia } from "@/lib/admin/queries";

export default async function MediaPage() {
  const files = await adminMedia();
  return (
    <div className="flex flex-col gap-40">
      <h1 className="text-text-primary heading-h2">Images</h1>
      {files.length === 0 && <p className="text-text-secondary body-l">Images you add to posts appear here.</p>}
      <ul className="grid grid-cols-1 gap-24 md:grid-cols-2 lg:grid-cols-4">
        {files.map((f) => (
          <li key={f.id} className="flex flex-col items-start gap-12">
            {/* eslint-disable-next-line @next/next/no-img-element -- admin only, no need to spend image optimization on it */}
            <img src={f.url} alt="" width={f.width} height={f.height} loading="lazy" className="aspect-post-cover w-full rounded-sm bg-bg-surface object-contain" />
            <p className="text-text-secondary body-2xs">
              {f.width} × {f.height} · {Math.round(f.size / 1024)} KB
              {f.usedIn.length > 0 && ` · used in «${f.usedIn.join("», «")}»`}
            </p>
            {f.usedIn.length === 0 && <ConfirmButton label="Delete" question="Delete this image? This can't be undone." action={deleteMedia.bind(null, f.id)} />}
          </li>
        ))}
      </ul>
    </div>
  );
}
