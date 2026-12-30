export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="px-20 pt-120">
      <div className="mx-auto flex w-full max-w-article flex-col gap-24">
        <div className="adm-skeleton h-56 w-full" />
        <div className="adm-skeleton h-24 w-full" />
        <div className="adm-skeleton h-200 w-full" />
      </div>
    </div>
  );
}
