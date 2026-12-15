"use client";

import { CaretLeftIcon } from "@phosphor-icons/react";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";

// The phone top bar. Home keeps the full bar: brand, name, language and
// profile. Every other page gets a slim one: back on the left, a small logo in
// the middle, language on the right. The profile is in the bottom bar there.
export function PhoneTopBar({
  homeHref,
  backLabel,
  full,
  logo,
  end,
}: {
  homeHref: string;
  backLabel: string;
  // The whole bar on Home.
  full: ReactNode;
  // The small logo, linking Home.
  logo: ReactNode;
  // The right-hand end of the slim bar.
  end: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  if (pathname === homeHref) {
    return (
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 page-bar px-4 lg:hidden">
        {full}
      </header>
    );
  }

  // Back to wherever the person came from; Home when the page was opened
  // directly, with nothing in this tab to go back to.
  const goBack = () => {
    if (window.history.length > 1) {
      router.back();
    } else {
      router.push(homeHref);
    }
  };

  return (
    <header className="sticky top-0 z-30 grid h-12 grid-cols-[1fr_auto_1fr] items-center gap-3 page-bar px-3 lg:hidden">
      <button
        type="button"
        onClick={goBack}
        aria-label={backLabel}
        title={backLabel}
        className="flex size-9 items-center justify-center justify-self-start rounded-full bg-surface text-ink shadow-soft transition hover:bg-field"
      >
        <CaretLeftIcon weight="bold" className="size-4" aria-hidden />
      </button>
      {logo}
      <div className="flex justify-self-end">{end}</div>
    </header>
  );
}
