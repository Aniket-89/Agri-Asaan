import Link from "next/link";
import { DotsThreeOutlineIcon } from "@phosphor-icons/react/dist/ssr";

import { BrandMark } from "@/components/brand/brand-mark";
import { LanguageSwitcher } from "@/components/shared/language-switcher";
import { SignOutButton } from "@/components/shared/sign-out-button";
import { withLocale, type Dictionary, type Locale } from "@/lib/i18n";
import type { Branding } from "@/modules/branding";

import { BrandTokens } from "./brand-tokens";
import { bottomNavItems, type NavItem, type NavLabel } from "./nav-items";
import { BottomNavLink, SidebarLink } from "./nav-link";

type ShellProps = {
  branding: Branding;
  items: NavItem[];
  userName: string;
  roleLabel: string;
  organizationName: string;
  locale: Locale;
  t: Dictionary;
};

function navLabel(label: NavLabel, t: Dictionary): string {
  const labels: Record<NavLabel, string> = {
    home: t.shell.home,
    bookings: t.dashboard.bookingsLink,
    myFarm: t.dashboard.myFarmLink,
    myBookings: t.dashboard.myBookingsLink,
    profile: t.shell.profile,
    myJobs: t.dashboard.myJobsLink,
    farmers: t.dashboard.farmersLink,
    map: t.maps.overviewLink,
    fleet: t.dashboard.fleetLink,
    slots: t.dashboard.slotsLink,
    territory: t.dashboard.territoryLink,
  };
  return labels[label];
}

// Up to two letters from the person's name, for the avatar.
function initials(name: string): string {
  const letters = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => Array.from(part)[0] ?? "");
  return letters.join("").toUpperCase();
}

function Avatar({ name, className = "size-9" }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center rounded-full bg-olive-300 text-xs font-semibold text-olive-950 ${className}`}
    >
      {initials(name)}
    </span>
  );
}

export function AppShell({
  branding,
  items,
  userName,
  roleLabel,
  organizationName,
  locale,
  t,
}: ShellProps) {
  const bottom = bottomNavItems(items);
  const overflow = items.slice(bottom.items.length);
  const href = (path: string) => withLocale(locale, path);
  const languages = (
    <LanguageSwitcher
      current={locale}
      label={t.language.label}
      names={{ en: t.language.enShort, hi: t.language.hiShort }}
    />
  );

  return (
    <>
      <BrandTokens branding={branding} />

      {/* Desktop: fixed sidebar in the darkest brand shade. */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-olive-950 lg:flex">
        <Link href={href("/dashboard")} className="flex items-center gap-2.5 px-5 pt-5 pb-6">
          <BrandMark branding={branding} className="size-8" />
          <span className="truncate text-[15px] font-bold tracking-tight text-white">
            {branding.name}
          </span>
        </Link>
        <nav aria-label={t.shell.navigation} className="flex-1 space-y-1 overflow-y-auto px-3">
          {items.map((item) => (
            <SidebarLink
              key={item.path}
              href={href(item.path)}
              label={navLabel(item.label, t)}
              icon={item.icon}
              exact={item.exact}
            />
          ))}
        </nav>
        <div className="m-3 flex items-center gap-1 rounded-card bg-olive-900 p-1.5">
          <Link
            href={href("/dashboard/profile")}
            aria-label={t.shell.openProfile}
            className="flex min-w-0 flex-1 items-center gap-2.5 rounded-control px-1.5 py-1"
          >
            <Avatar name={userName} className="size-8" />
            <span className="min-w-0">
              <span className="block truncate text-[13px] font-semibold text-white">
                {userName}
              </span>
              <span className="block truncate text-[11.5px] text-olive-300">{roleLabel}</span>
            </span>
          </Link>
          <SignOutButton label={t.shell.signOut} iconOnly />
        </div>
      </aside>

      {/* Desktop: slim top bar with the organisation and the language switch. */}
      <header className="sticky top-0 z-20 hidden h-14 items-center justify-between gap-4 border-b border-line bg-canvas/95 pr-8 pl-[17rem] backdrop-blur lg:flex">
        <span className="truncate text-[13px] text-ink-faint">{organizationName}</span>
        {languages}
      </header>

      {/* Phones and tablets: top bar. */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 bg-canvas/95 px-4 backdrop-blur lg:hidden">
        <Link href={href("/dashboard")} className="flex min-w-0 items-center gap-2.5">
          <BrandMark branding={branding} className="size-8" />
          <span className="truncate text-base font-bold tracking-tight text-ink">
            {branding.name}
          </span>
        </Link>
        <div className="flex items-center gap-2">
          {languages}
          <Link
            href={href("/dashboard/profile")}
            aria-label={t.shell.openProfile}
            className="flex size-11 items-center justify-center rounded-full"
          >
            <Avatar name={userName} />
          </Link>
        </div>
      </header>

      {/* Phones and tablets: bottom navigation. */}
      <nav
        aria-label={t.shell.navigation}
        className="fixed inset-x-0 bottom-0 z-30 flex gap-1 bg-surface px-2 pb-[env(safe-area-inset-bottom)] shadow-nav lg:hidden"
      >
        {bottom.items.map((item) => (
          <BottomNavLink
            key={item.path}
            href={href(item.path)}
            label={navLabel(item.label, t)}
            icon={item.icon}
            exact={item.exact}
          />
        ))}
        {bottom.more ? (
          <details className="group relative flex flex-1">
            <summary className="flex min-h-16 flex-1 cursor-pointer list-none flex-col items-center justify-center gap-1 text-[11px] font-semibold text-ink-faint [&::-webkit-details-marker]:hidden">
              <span className="flex h-8 w-14 items-center justify-center rounded-control group-open:bg-olive-100 group-open:text-olive-700">
                <DotsThreeOutlineIcon className="size-[22px]" aria-hidden />
              </span>
              {t.shell.more}
            </summary>
            <div className="absolute right-1 bottom-full mb-2 w-60 space-y-1 rounded-card bg-surface p-2 shadow-raised">
              {overflow.map((item) => (
                <SidebarLink
                  key={item.path}
                  href={href(item.path)}
                  label={navLabel(item.label, t)}
                  icon={item.icon}
                  tone="light"
                />
              ))}
            </div>
          </details>
        ) : null}
      </nav>
    </>
  );
}
