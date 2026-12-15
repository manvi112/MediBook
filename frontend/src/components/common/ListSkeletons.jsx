import { Skeleton } from '@/components/ui/skeleton';


export const CardGridSkeleton = ({ count = 4, columns = 'sm:grid-cols-2' }) => (
  <div className={`grid gap-4 ${columns}`} aria-hidden="true">
    {Array.from({ length: count }, (_, i) => (
      <div key={i} className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-start justify-between gap-3">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-6 w-24 rounded-full" />
        </div>

        <Skeleton className="mt-3 h-6 w-44" />

        <div className="mt-4 space-y-2 border-t border-border pt-4">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-3.5 w-40" />
        </div>

        <Skeleton className="mt-5 h-3 w-20" />
      </div>
    ))}
  </div>
);

export const RowListSkeleton = ({ count = 5 }) => (
  <div className="grid gap-2" aria-hidden="true">
    {Array.from({ length: count }, (_, i) => (
      <div
        key={i}
        className="flex items-center gap-4 rounded-lg border border-border bg-card px-4 py-3"
      >
        <div className="w-24 shrink-0 space-y-1.5">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-3 w-12" />
        </div>

        <Skeleton className="h-4 flex-1" />
        <Skeleton className="h-6 w-24 shrink-0 rounded-full" />
      </div>
    ))}
  </div>
);
