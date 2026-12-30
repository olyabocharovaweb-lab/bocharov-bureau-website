export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="flex flex-col gap-24">
      <div className="adm-skeleton h-40 w-120" />
      <div className="grid grid-cols-2 gap-x-16 gap-y-28 md:grid-cols-3 lg:grid-cols-4">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <div key={i} className="flex flex-col gap-8">
            <div className="adm-skeleton aspect-post-cover w-full" />
            <div className="adm-skeleton h-16 w-1/2" />
          </div>
        ))}
      </div>
    </div>
  );
}
