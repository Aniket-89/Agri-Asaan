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
// by a filled chip, not a filled icon.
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
} as const;

export type NavIcon = keyof typeof ICONS;

type NavLinkProps = {
  href: string;
  label: string;
  icon: NavIcon;
  exact?: boolean;
  also?: string;
};

// Highlights the current section: exact match for Home, prefix match for the
// rest (so a booking's detail page keeps "Bookings" active).
function useIsActive({ href, exact, also }: Pick<NavLinkProps, "href" | "exact" | "also">) {
  const current = stripLocale(usePathname()).path;
  const within = (path: string) => current === path || current.startsWith(`${path}/`);
  const target = stripLocale(href).path;
  return exact ? current === target : within(target) || (also !== undefined && within(also));
}

// An item of the slim desktop menu: icon over one word. The current page is
// a white chip on the black.
export function RailLink({ title, ...item }: NavLinkProps & { title: string }) {
  const active = useIsActive(item);
  const Icon = ICONS[item.icon];
  return (
    <Link
      href={item.href}
      title={title}
      aria-current={active ? "page" : undefined}
      className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl px-1 text-[11.5px] transition ${
        active
          ? "bg-white font-semibold text-ink"
          : "font-medium text-white/70 hover:bg-olive-800 hover:text-white"
      }`}
    >
      <Icon weight={active ? "bold" : "regular"} className="size-5 shrink-0" aria-hidden />
      <span className="max-w-full truncate">{item.label}</span>
    </Link>
  );
}

// A row in the phone "More" menu.
function MenuLink(item: NavLinkProps) {
  const active = useIsActive(item);
  const Icon = ICONS[item.icon];
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={`flex min-h-12 items-center gap-3 rounded-2xl px-4 font-medium transition ${
        active ? "bg-olive-950 text-white" : "text-ink hover:bg-canvas"
      }`}
    >
      <Icon weight={active ? "bold" : "regular"} className="size-5 shrink-0" aria-hidden />
      {item.label}
    </Link>
  );
}

const BOTTOM_ITEM =
  "flex min-h-13 w-full flex-col items-center justify-center gap-0.5 rounded-full text-[11px] leading-tight font-semibold transition";

export function BottomNavLink(item: NavLinkProps) {
  const active = useIsActive(item);
  const Icon = ICONS[item.icon];
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={`${BOTTOM_ITEM} flex-1 ${active ? "bg-olive-950 text-white" : "text-ink-muted"}`}
    >
      <Icon weight={active ? "bold" : "regular"} className="size-5" aria-hidden />
      <span className="max-w-full truncate px-1">{item.label}</span>
    </Link>
  );
}

// The phone bar's "More": the sections that do not fit, in a menu above it.
// Keyed by path so it closes once a section opens, and black while the
// current page is one of its own.
export function MoreMenu({ label, items }: { label: string; items: NavLinkProps[] }) {
  const pathname = usePathname();
  const current = stripLocale(pathname).path;
  const active = items.some((item) => current.startsWith(stripLocale(item.href).path));
  return (
    <details key={pathname} className="group relative flex flex-1">
      <summary
        className={`${BOTTOM_ITEM} cursor-pointer list-none [&::-webkit-details-marker]:hidden ${
          active ? "bg-olive-950 text-white" : "text-ink-muted group-open:bg-canvas"
        }`}
      >
        <DotsThreeOutlineIcon className="size-5" aria-hidden />
        {label}
      </summary>
      <div className="absolute right-0 bottom-full mb-4 w-60 space-y-1 rounded-card bg-surface p-2 shadow-float">
        {items.map((item) => (
          <MenuLink key={item.href} {...item} />
        ))}
      </div>
    </details>
  );
}
