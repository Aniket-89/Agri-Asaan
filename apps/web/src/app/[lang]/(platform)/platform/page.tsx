import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import {
  ArrowRightIcon,
  BuildingsIcon,
  ShieldCheckIcon,
  UserGearIcon,
} from "@phosphor-icons/react/dist/ssr";

import { Page, PageHeader, PageSkeleton } from "@/components/ui";
import { format, withLocale } from "@/lib/i18n";
import { getDictionary } from "@/lib/i18n/dictionary";
import { getPlatformContext } from "@/modules/platform";

export const instant = false;

async function Overview() {
  await connection();
  const { locale, t } = await getDictionary();
  const context = await getPlatformContext();
  if (!context) {
    return null;
  }
  const p = t.platform;
  const [{ data: organizations }, { data: staff }] = await Promise.all([
    context.supabase.from("organizations").select("id, is_active"),
    context.supabase.from("platform_staff").select("id"),
  ]);
  const total = organizations?.length ?? 0;
  const active = (organizations ?? []).filter((organization) => organization.is_active).length;

  // Other staff rows are visible only to the platform owner and system admins.
  const seesStaff = context.role === "platform_owner" || context.role === "system_admin";
  const tiles = [
    {
      icon: ShieldCheckIcon,
      label: p.overview.yourRole,
      value: p.roles[context.role],
      note: undefined,
      href: null,
    },
    {
      icon: BuildingsIcon,
      label: p.overview.organizations,
      value: String(total),
      note: format(p.overview.activeCount, { count: active }),
      href: "/platform/organizations",
    },
    ...(seesStaff
      ? [
          {
            icon: UserGearIcon,
            label: p.overview.staff,
            value: String(staff?.length ?? 0),
            note: undefined,
            href: "/platform/staff",
          },
        ]
      : []),
  ];

  return (
    <>
      <PageHeader title={p.overview.heading} description={p.overview.intro} />
      <div className="grid gap-3 sm:grid-cols-3">
        {tiles.map(({ icon: Icon, label, value, note, href }) => {
          const body = (
            <>
              <span className="flex size-10 items-center justify-center rounded-[10px] bg-field text-leaf shadow-inset">
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="mt-3 block text-[13px] font-semibold text-ink-muted">{label}</span>
              <span className="mt-0.5 block text-2xl font-bold tracking-tight text-ink tabular-nums">
                {value}
              </span>
              {note ? <span className="block text-sm text-ink-muted">{note}</span> : null}
              {href ? (
                <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand">
                  {p.overview.open}
                  <ArrowRightIcon className="size-4" aria-hidden />
                </span>
              ) : null}
            </>
          );
          const className = "block rounded-[14px] bg-surface p-4 shadow-soft sm:p-5";
          return href ? (
            <Link
              key={label}
              href={withLocale(locale, href)}
              className={`${className} transition hover:shadow-raised`}
            >
              {body}
            </Link>
          ) : (
            <div key={label} className={className}>
              {body}
            </div>
          );
        })}
      </div>
    </>
  );
}

export default function PlatformOverviewPage() {
  return (
    <Page width="wide">
      <Suspense fallback={<PageSkeleton />}>
        <Overview />
      </Suspense>
    </Page>
  );
}
