export function EventCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
      <div className="aspect-[16/10] w-full skeleton-shimmer" />
      <div className="space-y-3 p-5">
        <div className="flex justify-between">
          <div className="h-5 w-20 rounded-full skeleton-shimmer" />
          <div className="h-4 w-14 rounded skeleton-shimmer" />
        </div>
        <div className="h-6 w-3/4 rounded-lg skeleton-shimmer" />
        <div className="h-4 w-full rounded skeleton-shimmer" />
        <div className="h-4 w-2/3 rounded skeleton-shimmer" />
        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
          <div className="h-6 w-20 rounded skeleton-shimmer" />
          <div className="h-9 w-28 rounded-xl skeleton-shimmer" />
        </div>
      </div>
    </div>
  );
}

export function BookingsSkeleton() {
  return (
    <div className="space-y-4">
      {[1, 2, 3].map((item) => (
        <div
          key={item}
          className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center"
        >
          <div className="h-24 w-full rounded-xl skeleton-shimmer sm:w-36 shrink-0" />
          <div className="flex-1 space-y-2.5">
            <div className="h-5 w-24 rounded-full skeleton-shimmer" />
            <div className="h-6 w-1/2 rounded skeleton-shimmer" />
            <div className="h-4 w-2/3 rounded skeleton-shimmer" />
          </div>
          <div className="h-10 w-32 rounded-xl skeleton-shimmer" />
        </div>
      ))}
    </div>
  );
}

export function AdminSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-28 rounded-2xl border border-slate-200 bg-white p-5 skeleton-shimmer" />
        ))}
      </div>
      <div className="h-80 rounded-2xl border border-slate-200 bg-white skeleton-shimmer" />
    </div>
  );
}
