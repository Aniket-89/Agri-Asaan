import { lang } from "next/root-params";

import { ErrorScreen } from "@/components/shared/error-screen";
import { errorStringsFor } from "@/lib/i18n/error-strings";

// Unknown addresses (through [...missing]) and records that do not exist.
export default async function LangNotFound() {
  const { locale, strings } = errorStringsFor(await lang());
  return (
    <ErrorScreen kind="not-found" strings={strings} homeHref={`/${locale}/dashboard`} fullScreen />
  );
}
