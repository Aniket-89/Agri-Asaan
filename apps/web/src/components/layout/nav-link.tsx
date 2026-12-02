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

// A sidebar row (desktop) or a row in the phone "More" menu.
export function SidebarLink({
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
      className={`flex min-h-11 items-center gap-3 rounded-[10px] px-3 font-semibold transition ${
        active
          ? "bg-field text-brand shadow-inset"
          : "text-ink-muted hover:bg-canvas hover:text-ink"
      }`}
    >
      <Icon weight={active ? "bold" : "regular"} className="size-5 shrink-0" aria-hidden />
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
      className={`flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-xs font-semibold transition ${
        active ? "text-brand" : "text-ink-muted"
      }`}
    >
      <span
        className={`flex h-8 w-14 items-center justify-center rounded-full transition ${
          active ? "bg-field shadow-inset" : ""
        }`}
      >
        <Icon weight={active ? "bold" : "regular"} className="size-[22px]" aria-hidden />
      </span>
      <span className="max-w-full truncate px-1">{label}</span>
    </Link>
  );
}
