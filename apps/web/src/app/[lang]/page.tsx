import { redirect } from "next/navigation";

import { withLocale } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/dictionary";

export default async function HomePage() {
  const locale = await getLocale();
  redirect(withLocale(locale, "/farmer"));
}
