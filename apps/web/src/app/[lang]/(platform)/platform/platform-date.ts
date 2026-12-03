import type { Locale } from "@/lib/i18n";

// "3 Dec 2026" on the platform pages, in the reader's language.
export function platformDate(value: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}
