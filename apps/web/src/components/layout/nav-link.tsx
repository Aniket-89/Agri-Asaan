"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ClipboardTextIcon,
  ClockIcon,
  DotsThreeOutlineIcon,
  DroneIcon,
  HouseIcon,
  ListChecksIcon,
  MapPinAreaIcon,
  MapTrifoldIcon,
  UserIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react";

import { stripLocale } from "@/lib/i18n/config";

// Outline icons throughout navigation (ADR 0031); the active item is marked
// by colour and a pressed-in surface, not a filled icon.
const ICONS = {
  home: HouseIcon,
  bookings: ClipboardTextIcon,
  myFarm: MapTrifoldIcon,
  myJobs: ListChecksIcon,
  farmers: UsersThreeIcon,
  map: MapTrifoldIcon,
  fleet: DroneIcon,
  slots: ClockIcon,
  territory: MapPinAreaIcon,
  profile: UserIcon,
  more: DotsThreeOutlineIcon,
} as const;

export type NavIcon = keyof typeof ICONS;

// Highlights the current section: exact match for Home, prefix match for the
// rest (so a booking's detail page keeps "Bookings" active).
function useIsActive(href: string, exact: boolean): boolean {
  const current = stripLocale(usePathname()).path;
  const target = stripLocale(href).path;
  return exact ? current === target : current === target || current.startsWith(`${target}/`);
}

// A sidebar row (desktop, on the dark sidebar) or, with `tone="light"`, a
// row in the phone "More" menu. The current page is a lighter olive fill.
export function SidebarLink({
  href,
  label,
  icon,
  exact = false,
  tone = "dark",
}: {
  href: string;
  label: string;
  icon: NavIcon;
  exact?: boolean;
  tone?: "dark" | "light";
}) {
  const active = useIsActive(href, exact);
  const Icon = ICONS[icon];
  const tones =
    tone === "dark"
      ? active
        ? "bg-olive-800 text-white shadow-[inset_3px_0_0_var(--olive-300)] [&>svg]:text-olive-300"
        : "text-olive-200/75 hover:bg-olive-900 hover:text-white"
      : active
        ? "bg-olive-100 text-olive-900"
        : "text-ink-muted hover:text-ink";
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex min-h-10 items-center gap-3 rounded-control px-3 text-[13.5px] font-medium transition ${tones}`}
    >
      <Icon weight={active ? "bold" : "regular"} className="size-[18px] shrink-0" aria-hidden />
      {label}
    </Link>
  );
}

export function BottomNavLink({
  href,
  label,
  icon,
  exact = false,
}: {
  href: string;
  label: string;
  icon: NavIcon;
  exact?: boolean;
}) {
  const active = useIsActive(href, exact);
  const Icon = ICONS[icon];
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-semibold transition ${
        active ? "text-olive-900" : "text-ink-faint"
      }`}
    >
      <span
        className={`flex h-8 w-14 items-center justify-center rounded-control transition ${
          active ? "bg-olive-100 text-olive-700" : ""
        }`}
      >
        <Icon weight={active ? "bold" : "regular"} className="size-[22px]" aria-hidden />
      </span>
      <span className="max-w-full truncate px-1">{label}</span>
    </Link>
  );
}
