"use client";

import { useParams } from "next/navigation";

import { ErrorScreen } from "@/components/shared/error-screen";
import { errorStringsFor } from "@/lib/i18n/error-strings";

// A dashboard page that fails: the menu stays, so people are never stranded.
export default function DashboardError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  const { locale, strings } = errorStringsFor(useParams().lang);
  return (
    <ErrorScreen
      kind="error"
      strings={strings}
      homeHref={`/${locale}/dashboard`}
      onRetry={retry}
      digest={error.digest}
    />
  );
}
