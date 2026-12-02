// Loading placeholders (ADR 0031). A shape in the mineral surface with a slow
// pulse that stops for people who prefer reduced motion. Compose them into
// the rough layout of the page that is loading, so a tap gives instant
// feedback and the page does not jump when content arrives.
export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`rounded-lg bg-field motion-safe:animate-pulse ${className}`} />
  );
}

// A white card holding placeholder lines, like a Panel while it loads.
export function SkeletonCard({
  lines = 3,
  className = "",
}: {
  lines?: number;
  className?: string;
}) {
  return (
    <div
      aria-hidden
      className={`space-y-3 rounded-[14px] bg-surface p-4 shadow-soft sm:p-5 ${className}`}
    >
      <Skeleton className="h-5 w-2/5" />
      {Array.from({ length: lines }, (_, index) => (
        <Skeleton key={index} className={`h-3.5 ${index === lines - 1 ? "w-3/5" : "w-full"}`} />
      ))}
    </div>
  );
}

// A list card of rows (field, booking, job), each with a thumbnail and two
// lines of text.
export function SkeletonList({ rows = 3 }: { rows?: number }) {
  return (
    <div aria-hidden className="divide-y divide-line rounded-[14px] bg-surface shadow-soft">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex min-h-16 items-center gap-3 px-4 py-3">
          <Skeleton className="size-12 shrink-0 rounded-lg" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-3 w-3/4" />
          </div>
          <Skeleton className="h-6 w-16 rounded-md" />
        </div>
      ))}
    </div>
  );
}
