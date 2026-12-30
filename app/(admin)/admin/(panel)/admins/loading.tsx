export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="flex max-w-article flex-col gap-32">
      <div className="adm-skeleton h-40 w-120" />
      <div className="adm-skeleton h-72 w-full" />
      <div className="flex flex-col">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex min-h-72 items-center gap-12">
            <div className="adm-skeleton size-40 shrink-0" />
            <div className="adm-skeleton h-20 w-1/2" />
          </div>
        ))}
      </div>
    </div>
  );
}
