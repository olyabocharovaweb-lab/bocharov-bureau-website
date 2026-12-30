/** The posts list before its data: same sizes, so nothing jumps. */
export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="flex flex-col gap-24">
      <div className="adm-skeleton h-40 w-120" />
      <div className="flex flex-col gap-16">
        <div className="adm-skeleton h-40 w-full max-w-adm-settings" />
        <div className="flex flex-col">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-16 py-12">
              <div className="adm-skeleton aspect-post-cover w-72 shrink-0 md:w-120" />
              <div className="flex flex-1 flex-col gap-10">
                <div className="adm-skeleton h-20 w-2/3" />
                <div className="adm-skeleton h-16 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
