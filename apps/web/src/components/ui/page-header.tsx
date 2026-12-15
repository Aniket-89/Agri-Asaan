import Link from "next/link";
import type { ReactNode } from "react";
import { CaretLeftIcon } from "@phosphor-icons/react/dist/ssr";

export function PageHeader({
  title,
  description,
  action,
  large = false,
  back,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  // A big, light title.
  large?: boolean;
  // A round back button before the title, on computers; phones have one in
  // the top bar.
  back?: { href: string; label: string };
}) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
      <div className="flex min-w-0 items-center gap-3.5">
        {back ? (
          <Link
            href={back.href}
            aria-label={back.label}
            title={back.label}
            className="hidden size-11 shrink-0 items-center justify-center rounded-full bg-surface text-ink shadow-soft transition hover:bg-field lg:flex"
          >
            <CaretLeftIcon weight="bold" className="size-4" aria-hidden />
          </Link>
        ) : null}
        <div className="min-w-0 space-y-1.5">
          <h1
            className={`leading-[1.15] text-olive-950 ${
              large
                ? "text-[28px] font-normal tracking-[-0.035em] lg:text-[34px]"
                : "text-[26px] font-bold tracking-[-0.025em] lg:text-[24px]"
            }`}
          >
            {title}
          </h1>
          {description ? (
            <p className="max-w-prose text-[15px] text-ink-muted tabular-nums">{description}</p>
          ) : null}
        </div>
      </div>
      {action}
    </header>
  );
}
