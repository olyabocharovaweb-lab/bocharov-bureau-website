export default function Loading() {
  return (
    <div role="status" aria-label="Loading">
      <div className="h-56 border-b border-border-default" />
      <div className="px-20 pt-40 lg:pt-56">
        <div className="mx-auto flex w-full max-w-article flex-col gap-24">
          <div className="adm-skeleton h-48 w-full" />
          <div className="adm-skeleton h-24 w-full" />
          <div className="adm-skeleton h-72 w-full" />
          <div className="adm-skeleton h-200 w-full" />
        </div>
      </div>
    </div>
  );
}
