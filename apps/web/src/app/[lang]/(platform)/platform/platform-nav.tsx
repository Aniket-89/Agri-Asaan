"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BuildingsIcon, SquaresFourIcon, UserGearIcon } from "@phosphor-icons/react";

import { stripLocale } from "@/lib/i18n/config";

const ITEMS = [
  { key: "overview", path: "/platform", icon: SquaresFourIcon, exact: true },
  { key: "organizations", path: "/platform/organizations", icon: BuildingsIcon, exact: false },
  { key: "staff", path: "/platform/staff", icon: UserGearIcon, exact: false },
] as const;

type NavKey = (typeof ITEMS)[number]["key"];

// The three platform sections as tabs on a pressed-in track (ADR 0031). The
// current one is a raised white chip; on phones the labels stay visible.
export function PlatformNav({
  locale,
  label,
  labels,
}: {
  locale: string;
  label: string;
  labels: Record<NavKey, string>;
}) {
  const current = stripLocale(usePathname()).path;
  return (
    <nav
      aria-label={label}
      className="grid auto-cols-fr grid-flow-col gap-1 rounded-xl bg-field p-1 shadow-inset"
    >
      {ITEMS.map(({ key, path, icon: Icon, exact }) => {
        const active = exact ? current === path : current.startsWith(path);
        return (
          <Link
            key={key}
            href={`/${locale}${path}`}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-11 items-center justify-center gap-2 rounded-control px-2 text-center text-[13px] font-semibold transition ${
              active ? "bg-surface text-brand shadow-soft" : "text-ink-muted hover:text-ink"
            }`}
          >
            <Icon className="hidden size-[18px] shrink-0 sm:block" aria-hidden />
            {labels[key]}
          </Link>
        );
      })}
    </nav>
  );
}
