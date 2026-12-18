import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowClockwiseIcon, HouseIcon } from "@phosphor-icons/react/dist/ssr";

import { buttonClass } from "@/components/ui/button-class";

import { AppIcon } from "./app-icon";
import { format } from "@/lib/i18n/format";
import type { ErrorStrings } from "@/lib/i18n/error-strings";

// The error and "not found" pages: the brand's app icon (drawn per hostname,
// so a white-label site shows its own), a plain message and a way forward.
// No data is fetched, so it renders even when the database is down.
export function ErrorScreen({
  kind,
  strings,
  homeHref,
  onRetry,
  digest,
  fullScreen = false,
}: {
  kind: "error" | "not-found";
  strings: ErrorStrings;
  homeHref: string;
  onRetry?: () => void;
  digest?: string;
  fullScreen?: boolean;
}) {
  const card: ReactNode = (
    <div
      role={kind === "error" ? "alert" : undefined}
      className="mx-auto w-full max-w-md space-y-5 rounded-card bg-surface p-6 text-center shadow-soft sm:p-8"
    >
      <AppIcon className="mx-auto size-16 rounded-2xl shadow-soft" />
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-ink">
          {kind === "error" ? strings.errorTitle : strings.notFoundTitle}
        </h1>
        <p className="text-ink-muted">
          {kind === "error" ? strings.errorText : strings.notFoundText}
        </p>
      </div>
      <div className="space-y-2">
        {onRetry ? (
          <button type="button" onClick={onRetry} className={buttonClass({ block: true })}>
            <ArrowClockwiseIcon weight="bold" className="size-5" aria-hidden />
            {strings.retry}
          </button>
        ) : null}
        <Link
          href={homeHref}
          className={buttonClass({ variant: onRetry ? "quiet" : "primary", block: true })}
        >
          <HouseIcon weight="bold" className="size-5" aria-hidden />
          {strings.home}
        </Link>
      </div>
      {digest ? (
        <p className="text-xs text-ink-faint">{format(strings.reference, { digest })}</p>
      ) : null}
    </div>
  );

  return fullScreen ? (
    <main className="flex min-h-dvh items-center px-4 py-12">{card}</main>
  ) : (
    <div className="py-6 sm:py-12">{card}</div>
  );
}
