"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { LOCALES, stripLocale, withLocale, type Locale } from "@/lib/i18n/config";

type LanguageSwitcherProps = {
  current: Locale;
  label: string;
  // Each language's name written in that language, e.g. { en: "English", hi: "हिन्दी" }.
  names: Record<Locale, string>;
};

// A small olive-tinted switch; the current language is a white chip. It sits
// in the top bar, out of the way of the page's own controls.
export function LanguageSwitcher({ current, label, names }: LanguageSwitcherProps) {
  const { path } = stripLocale(usePathname());

  return (
    <nav aria-label={label} className="flex gap-0.5 rounded-control bg-olive-100 p-[3px] text-xs">
      {LOCALES.map((locale) => (
        <Link
          key={locale}
          href={withLocale(locale, path)}
          hrefLang={locale}
          lang={locale}
          prefetch={false}
          aria-current={locale === current ? "true" : undefined}
          className={`flex min-h-8 min-w-9 flex-1 items-center justify-center rounded-[9px] px-2 font-semibold transition ${
            locale === current
              ? "bg-white text-olive-900 shadow-lift"
              : "text-olive-800/65 hover:text-olive-950"
          }`}
        >
          {names[locale]}
        </Link>
      ))}
    </nav>
  );
}
