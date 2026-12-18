import { lang } from "next/root-params";

import { ErrorScreen } from "@/components/shared/error-screen";
import { errorStringsFor } from "@/lib/i18n/error-strings";

// A farmer, field or booking that does not exist (or is not visible to this
// person): shown inside the dashboard, menu and all.
export default async function DashboardNotFound() {
  const { locale, strings } = errorStringsFor(await lang());
  return <ErrorScreen kind="not-found" strings={strings} homeHref={`/${locale}/dashboard`} />;
}
