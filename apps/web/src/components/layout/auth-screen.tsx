import { Suspense, type ReactNode } from "react";

import { BrandMark } from "@/components/brand/brand-mark";
import { LanguageSwitcher } from "@/components/shared/language-switcher";
import { getRequestBranding } from "@/lib/branding/request-branding";
import { getDictionary } from "@/lib/i18n/dictionary";

import { BrandTokens } from "./brand-tokens";

// The organization's mark and name, resolved per request (white-label). It
// also sets the brand colour tokens for the whole screen.
async function AuthBrand() {
  const branding = await getRequestBranding();
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <BrandTokens branding={branding} />
      <BrandMark branding={branding} className="size-8" />
      <span className="truncate text-base font-bold tracking-tight text-ink">{branding.name}</span>
    </span>
  );
}

// Sign-in, registration and password screens: the app's header (brand on the
// left, language on the right) over a single white card on the stone canvas.
export async function AuthScreen({ children }: { children: ReactNode }) {
  const { locale, t } = await getDictionary();
  return (
    <div className="min-h-dvh bg-canvas px-4 pb-12">
      <header className="mx-auto flex h-16 w-full max-w-md items-center justify-between gap-3">
        {/* Brand-neutral fallback so a white-label domain never flashes another brand. */}
        <Suspense fallback={<span aria-hidden="true" className="size-8" />}>
          <AuthBrand />
        </Suspense>
        <LanguageSwitcher
          current={locale}
          label={t.language.label}
          names={{ en: t.language.enShort, hi: t.language.hiShort }}
        />
      </header>
      <main className="mx-auto mt-4 w-full max-w-md space-y-5 rounded-[14px] bg-surface p-6 shadow-soft sm:mt-10 sm:p-8">
        {children}
      </main>
    </div>
  );
}
