import { Skeleton, SkeletonCard, SkeletonList } from "./skeleton";

// Placeholder while a page's data loads: a heading, a main card and a list,
// the shape most pages share. Pages with their own layout (the field page,
// for one) use a skeleton matching it instead.
export function PageSkeleton() {
  return (
    <div aria-busy="true" className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-3.5 w-40" />
        <Skeleton className="h-7 w-2/3 max-w-sm" />
      </div>
      <SkeletonCard lines={2} />
      <div className="space-y-3">
        <Skeleton className="h-5 w-32" />
        <SkeletonList rows={3} />
      </div>
    </div>
  );
}
