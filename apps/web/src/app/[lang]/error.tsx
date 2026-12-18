"use client";

import { useParams } from "next/navigation";

import { ErrorScreen } from "@/components/shared/error-screen";
import { errorStringsFor } from "@/lib/i18n/error-strings";

// Any page that fails outside the dashboard (sign-in, registration), and the
// dashboard's own frame. Branded, in the page's language, with a retry.
export default function LangError({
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
      fullScreen
    />
  );
}
