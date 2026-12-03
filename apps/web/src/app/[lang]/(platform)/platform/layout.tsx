import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";

import { AgriAsaanMark } from "@/components/brand/brand-mark";
import { BrandTokens } from "@/components/layout/brand-tokens";
import { LanguageSwitcher } from "@/components/shared/language-switcher";
import { SignOutButton } from "@/components/shared/sign-out-button";
import { withLocale } from "@/lib/i18n";
import { getDictionary } from "@/lib/i18n/dictionary";
import { PLATFORM_DEFAULT_BRANDING } from "@/modules/branding";

import { PlatformNav } from "./platform-nav";

// The platform operator's own back office (ADR 0001), in the Terra look
// (ADR 0031) and always in AgriAsaan's brand, whichever site it is opened on.
// Access is checked by the middleware and again by each page.
async function PlatformBar() {
  await connection();
  const { locale, t } = await getDictionary();
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <a href={withLocale(locale, "/platform")} className="flex min-w-0 items-center gap-2.5">
          <AgriAsaanMark className="size-8" />
          <span className="truncate text-base font-bold tracking-tight text-ink">
            {PLATFORM_DEFAULT_BRANDING.name}
            <span className="font-semibold text-ink-muted"> · {t.platform.title}</span>
          </span>
        </a>
        <div className="flex items-center gap-1">
          <LanguageSwitcher
            current={locale}
            label={t.language.label}
            names={{ en: t.language.enShort, hi: t.language.hiShort }}
          />
          <SignOutButton label={t.shell.signOut} compact />
        </div>
      </div>
      <PlatformNav locale={locale} label={t.platform.navigation} labels={t.platform.nav} />
    </div>
  );
}

export default function PlatformLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-canvas">
      <BrandTokens branding={PLATFORM_DEFAULT_BRANDING} />
      <header className="sticky top-0 z-30 bg-canvas/95 backdrop-blur">
        <div className="mx-auto max-w-5xl px-4 pt-3 pb-3 sm:px-6">
          <Suspense fallback={<div className="h-[104px]" />}>
            <PlatformBar />
          </Suspense>
        </div>
      </header>
      {children}
    </div>
  );
}
