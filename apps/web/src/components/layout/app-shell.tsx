import Link from "next/link";

import { BrandMark } from "@/components/brand/brand-mark";
import { LanguageButton } from "@/components/shared/language-switcher";
import { SignOutButton } from "@/components/shared/sign-out-button";
import { withLocale, type Dictionary, type Locale } from "@/lib/i18n";
import type { Branding } from "@/modules/branding";

import { BrandTokens } from "./brand-tokens";
import { bottomNavItems, withProfile, type NavItem, type NavLabel } from "./nav-items";
import { PhoneTopBar } from "./phone-top-bar";
import { BottomNavLink, MoreMenu, RailLink } from "./nav-link";

type ShellProps = {
  branding: Branding;
  items: NavItem[];
  userName: string;
  roleLabel: string;
  locale: Locale;
  t: Dictionary;
};

function navLabel(label: NavLabel, t: Dictionary): string {
  const labels: Record<NavLabel, string> = {
    home: t.shell.home,
    bookings: t.dashboard.bookingsLink,
    myFarm: t.dashboard.myFarmLink,
    myBookings: t.dashboard.myBookingsLink,
    profile: t.shell.short.profile,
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
      className={`flex shrink-0 items-center justify-center rounded-full bg-sand text-xs font-semibold text-sand-ink ${className}`}
    >
      {initials(name)}
    </span>
  );
}

// Desktop: a slim floating black menu. Phones and tablets: a top bar with the
// brand, and a floating bottom bar. Both end in the avatar, which opens the
// profile page (account, language, sign out).
export function AppShell({ branding, items, userName, roleLabel, locale, t }: ShellProps) {
  const bottom = bottomNavItems(withProfile(items));
  const link = (item: NavItem) => ({
    href: withLocale(locale, item.path),
    icon: item.icon,
    exact: item.exact,
    also: item.also,
  });
  const home = withLocale(locale, "/dashboard");
  const profile = withLocale(locale, "/dashboard/profile");
  const languages = { en: t.language.enShort, hi: t.language.hiShort };

  return (
    <>
      <BrandTokens branding={branding} />

      <aside className="fixed inset-y-3 left-3 z-30 hidden w-[76px] flex-col items-stretch rounded-card bg-olive-950 p-2 lg:flex">
        <Link
          href={home}
          title={branding.name}
          className="mx-auto mt-1 mb-4 flex size-13 items-center justify-center rounded-2xl bg-white"
        >
          <BrandMark branding={branding} className="size-9" />
          <span className="sr-only">{branding.name}</span>
        </Link>
        <nav
          aria-label={t.shell.navigation}
          className="min-h-0 flex-1 space-y-1 overflow-y-auto [scrollbar-width:none]"
        >
          {items.map((item) => (
            <RailLink
              key={item.path}
              {...link(item)}
              label={t.shell.short[item.label]}
              title={navLabel(item.label, t)}
            />
          ))}
        </nav>
        <div className="flex flex-col items-center gap-1 pt-3 pb-1">
          <LanguageButton
            current={locale}
            names={languages}
            className="text-white/80 hover:bg-olive-800 hover:text-white"
          />
          <SignOutButton label={t.shell.signOut} iconOnly />
          <Link
            href={profile}
            title={[userName, roleLabel].filter(Boolean).join(", ")}
            className="mt-1 rounded-full"
          >
            <Avatar name={userName} className="size-11" />
            <span className="sr-only">{t.shell.openProfile}</span>
          </Link>
        </div>
      </aside>

      <PhoneTopBar
        homeHref={home}
        backLabel={t.shell.back}
        full={
          <>
            <Link href={home} className="flex min-w-0 items-center gap-2.5">
              <BrandMark branding={branding} className="size-8" />
              <span className="truncate text-base font-bold tracking-tight text-ink">
                {branding.name}
              </span>
            </Link>
            <div className="flex items-center gap-2">
              <LanguageButton current={locale} names={languages} className="bg-surface text-ink" />
              <Link href={profile} className="rounded-full">
                <Avatar name={userName} className="size-11" />
                <span className="sr-only">{t.shell.openProfile}</span>
              </Link>
            </div>
          </>
        }
        logo={
          <Link href={home} title={branding.name} className="flex items-center justify-center">
            <BrandMark branding={branding} className="size-6" />
            <span className="sr-only">{branding.name}</span>
          </Link>
        }
        end={
          <LanguageButton
            current={locale}
            names={languages}
            className="size-9! bg-surface text-xs! text-ink"
          />
        }
      />

      <nav
        aria-label={t.shell.navigation}
        className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-30 mx-auto flex max-w-lg gap-0.5 rounded-full bg-surface p-1.5 shadow-float lg:hidden"
      >
        {bottom.items.map((item) => (
          <BottomNavLink key={item.path} {...link(item)} label={t.shell.short[item.label]} />
        ))}
        {bottom.more ? (
          <MoreMenu
            label={t.shell.more}
            items={withProfile(items)
              .slice(bottom.items.length)
              .map((item) => ({ ...link(item), label: navLabel(item.label, t) }))}
          />
        ) : null}
      </nav>
    </>
  );
}
