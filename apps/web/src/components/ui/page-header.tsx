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
    <header className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
      <div className="min-w-0 space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-[28px] sm:leading-tight">
          {title}
        </h1>
        {description ? (
          <p className="max-w-prose text-ink-muted tabular-nums">{description}</p>
        ) : null}
      </div>
      {action}
    </header>
  );
}
