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
      className={`flex shrink-0 items-center justify-center rounded-full bg-leaf text-sm font-semibold text-white shadow-soft ${className}`}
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
  const languages = (short: boolean) => (
    <LanguageSwitcher
      current={locale}
      label={t.language.label}
      names={
        short
          ? { en: t.language.enShort, hi: t.language.hiShort }
          : { en: t.language.en, hi: t.language.hi }
      }
    />
  );

  return (
    <>
      <BrandTokens branding={branding} />

      {/* Desktop: fixed white sidebar. */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-surface shadow-[6px_0_16px_rgb(166_173_152/0.3)] lg:flex">
        <Link href={href("/dashboard")} className="flex items-center gap-3 px-5 py-5">
          <BrandMark branding={branding} className="size-9" />
          <span className="truncate text-lg font-bold tracking-tight text-ink">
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
        <div className="space-y-3 border-t border-line px-3 pt-4 pb-5">
          <Link
            href={href("/dashboard/profile")}
            aria-label={t.shell.openProfile}
            className="flex items-center gap-3 rounded-[10px] px-2 py-1.5 hover:bg-canvas"
          >
            <Avatar name={userName} />
            <span className="min-w-0">
              <span className="block truncate font-semibold text-ink">{userName}</span>
              <span className="block truncate text-xs text-ink-muted">
                {[roleLabel, organizationName].filter(Boolean).join(" · ")}
              </span>
            </span>
          </Link>
          {languages(false)}
          <SignOutButton label={t.shell.signOut} />
        </div>
      </aside>

      {/* Phones and tablets: top bar. */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 bg-canvas/95 px-4 backdrop-blur lg:hidden">
        <Link href={href("/dashboard")} className="flex min-w-0 items-center gap-2.5">
          <BrandMark branding={branding} className="size-8" />
          <span className="truncate text-base font-bold tracking-tight text-ink">
            {branding.name}
          </span>
        </Link>
        <div className="flex items-center gap-2">
          {languages(true)}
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
        className="fixed inset-x-0 bottom-0 z-30 flex bg-surface px-1 pb-[env(safe-area-inset-bottom)] shadow-nav lg:hidden"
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
            <summary className="flex min-h-16 flex-1 cursor-pointer list-none flex-col items-center justify-center gap-1 text-xs font-semibold text-ink-muted [&::-webkit-details-marker]:hidden">
              <span className="flex h-8 w-14 items-center justify-center rounded-full group-open:bg-field group-open:text-brand group-open:shadow-inset">
                <DotsThreeOutlineIcon className="size-[22px]" aria-hidden />
              </span>
              {t.shell.more}
            </summary>
            <div className="absolute right-1 bottom-full mb-2 w-60 space-y-1 rounded-[14px] bg-surface p-2 shadow-raised">
              {overflow.map((item) => (
                <SidebarLink
                  key={item.path}
                  href={href(item.path)}
                  label={navLabel(item.label, t)}
                  icon={item.icon}
                />
              ))}
            </div>
          </details>
        ) : null}
      </nav>
    </>
  );
}
