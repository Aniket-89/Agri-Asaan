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

// One tap to the other language, named in that language: a round button for
// the menu and the phone top bar. The profile page has the full switch.
export function LanguageButton({
  current,
  names,
  className,
}: Pick<LanguageSwitcherProps, "current" | "names"> & { className: string }) {
  const { path } = stripLocale(usePathname());
  const other = LOCALES.find((locale) => locale !== current) ?? current;
  return (
    <Link
      href={withLocale(other, path)}
      hrefLang={other}
      lang={other}
      prefetch={false}
      className={`flex size-11 shrink-0 items-center justify-center rounded-full text-sm font-semibold transition ${className}`}
    >
      {names[other]}
    </Link>
  );
}

// A small white switch; the current language is black. It sits
// in the top bar, out of the way of the page's own controls.
export function LanguageSwitcher({ current, label, names }: LanguageSwitcherProps) {
  const { path } = stripLocale(usePathname());

  return (
    <nav aria-label={label} className="flex gap-0.5 rounded-control bg-surface p-[3px] text-xs">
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
              ? "bg-olive-950 text-white"
              : "text-olive-800/65 hover:text-olive-950"
          }`}
        >
          {names[locale]}
        </Link>
      ))}
    </nav>
  );
}
