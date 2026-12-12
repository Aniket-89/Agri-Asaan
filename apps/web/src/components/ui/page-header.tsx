import type { ReactNode } from "react";

export function PageHeader({
  title,
  description,
  action,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
      <div className="min-w-0 space-y-1.5">
        <h1 className="text-[26px] leading-[1.15] font-bold tracking-[-0.025em] text-olive-950 sm:text-[28px]">
          {title}
        </h1>
        {description ? (
          <p className="max-w-prose text-[15px] text-ink-muted tabular-nums">{description}</p>
        ) : null}
      </div>
      {action}
    </header>
  );
}
