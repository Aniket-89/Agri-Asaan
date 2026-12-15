import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { PlusIcon, TrayIcon } from "@phosphor-icons/react/dist/ssr";

import { buttonClass, EmptyState, Page, PageHeader, PageSkeleton } from "@/components/ui";
import { format, withLocale, type Dictionary, type Locale } from "@/lib/i18n";
import { getDictionary } from "@/lib/i18n/dictionary";
import {
  addDays,
  BOOKING_SERVICE_TYPES,
  BOOKING_STATUSES,
  bookingDateWindow,
  bookingPlanFilterSchema,
  countByStatus,
  findBookings,
  firstBusyDay,
  groupBookings,
  isLateBooking,
  listActiveBookings,
  listPlannedBookings,
  loadSprayWeek,
  OPEN_BOOKING_STATUSES,
  weekOf,
  type BookingPlanFilter,
  type PlanBooking,
} from "@/modules/bookings";
import {
  formatAcres,
  formatBookingCount,
  formatBookingDay,
} from "@/modules/bookings/components/booking-ui";
import { getFleetScope } from "@/modules/drones";
import {
  getActiveMembershipContext,
  hasFeature,
  type ActiveMembershipContext,
} from "@/modules/organizations";
import { listPilots } from "@/modules/pilots";

import { PlanCard } from "./_planner/booking-card";
import { FilterBar, type FilterSelect } from "@/components/shared/filter-bar";
import { KeyNumbers, type KeyNumber } from "./_planner/key-numbers";
import { WaitingPanel } from "./_planner/waiting-panel";
import { WeekStrip } from "./_planner/week-strip";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.bookings.title };
}

const isManager = (context: ActiveMembershipContext) =>
  context.role === "organization_admin" || context.role === "regional_admin";

// "Tuesday, 15 December"
function longDay(date: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

// The menus worth offering: none with a single thing to choose. Areas and
// pilots are for region managers, who are the ones assigning them.
async function loadSelects(
  context: ActiveMembershipContext,
  filter: BookingPlanFilter,
  t: Dictionary["bookings"]
): Promise<FilterSelect[]> {
  const [scope, droneScan] = await Promise.all([
    isManager(context) ? getFleetScope(context) : null,
    hasFeature(context, "drone_scan"),
  ]);
  const pilots = scope ? await listPilots(context, scope) : [];
  const regions = (scope?.regions ?? []).filter(
    (region) => context.role === "organization_admin" || scope?.assignedRegionIds.has(region.id)
  );
  const selects: FilterSelect[] = [
    {
      name: "status",
      label: t.plan.status,
      value: filter.status ?? "",
      options: [
        { value: "all", label: t.plan.anyStatus },
        { value: "late", label: t.plan.late },
        ...BOOKING_STATUSES.map((status) => ({ value: status, label: t.statuses[status] })),
      ],
    },
    {
      name: "region",
      label: t.plan.area,
      value: filter.region ?? "",
      options: regions.map((region) => ({ value: region.id, label: region.name })),
    },
    {
      name: "pilot",
      label: t.pilot,
      value: filter.pilot ?? "",
      options: pilots.map((pilot) => ({ value: pilot.userId, label: pilot.name })),
    },
    {
      name: "service",
      label: t.plan.service,
      value: filter.service ?? "",
      options: droneScan
        ? BOOKING_SERVICE_TYPES.map((service) => ({
            value: service,
            label: t.serviceTypes[service],
          }))
        : [],
    },
  ];
  return selects.filter((select) => select.options.length > 1 || select.value !== "");
}

// Cards under a heading each: the time slots of a day, or the days of a search.
function CardGroups({
  groups,
  ...card
}: {
  groups: { key: string; title: string; bookings: PlanBooking[] }[];
  canManage: boolean;
  showSlot?: boolean;
  today: string;
  locale: Locale;
  t: Dictionary;
}) {
  return groups.map((group) => (
    <section key={group.key} aria-labelledby={`group-${group.key}`} className="space-y-2.5">
      <div className="flex items-baseline justify-between gap-3 px-1 tabular-nums">
        <h3 id={`group-${group.key}`} className="text-sm font-semibold text-ink">
          {group.title}
        </h3>
        <span className="text-[13px] text-ink-muted">
          {formatBookingCount(group.bookings.length, card.t.bookings)}
        </span>
      </div>
      <div className="space-y-3">
        {group.bookings.map((booking) => (
          <PlanCard key={booking.id} booking={booking} {...card} />
        ))}
      </div>
    </section>
  ));
}

async function Planner({
  searchParams,
  t,
  locale,
}: {
  searchParams: PageProps<"/[lang]/dashboard/bookings">["searchParams"];
  t: Dictionary;
  locale: Locale;
}) {
  await connection();
  const context = await getActiveMembershipContext();
  if (!context) {
    redirect(withLocale(locale, "/login"));
  }
  // This page is for staff. A farmer has their own bookings page.
  if (context.role === "farmer") {
    redirect(withLocale(locale, "/dashboard/my-bookings"));
  }
  const filter = bookingPlanFilterSchema.parse(await searchParams);
  const p = t.bookings.plan;
  const today = bookingDateWindow(new Date()).min;
  const days = weekOf(filter.day ?? today);
  const searching = filter.q !== undefined || filter.status !== undefined;

  const [planned, found, active, sprayWeek, selects] = await Promise.all([
    searching ? [] : listPlannedBookings(context, { from: days[0], to: days[6] }, filter, locale),
    searching ? findBookings(context, filter, today, locale) : null,
    listActiveBookings(context),
    loadSprayWeek(context, today),
    loadSelects(context, filter, t.bookings),
  ]);
  if (!planned || !active) {
    notFound();
  }

  const path = withLocale(locale, "/dashboard/bookings");
  // Moving between days keeps the menus.
  const dayHref = (day: string) => {
    const query = new URLSearchParams({ day });
    for (const key of ["region", "pilot", "service"] as const) {
      const value = filter[key];
      if (value) {
        query.set(key, value);
      }
    }
    return `${path}?${query}`;
  };
  const selected = filter.day ?? firstBusyDay(planned, today);
  const ofDay = planned.filter((booking) => booking.preferredDate === selected);
  const narrowed = Boolean(searching || filter.region || filter.pilot || filter.service);
  // Where an empty day can point to.
  const next = active
    .filter(
      (booking) =>
        booking.preferredDate > selected && OPEN_BOOKING_STATUSES.includes(booking.status)
    )
    .map((booking) => booking.preferredDate)
    .sort()[0];

  const counts = countByStatus(active);
  const late = active.filter((booking) => isLateBooking(booking, today)).length;
  const acres = sprayWeek.reduce((sum, day) => sum + day.acresDone + day.acresLeft, 0);
  const numbers: KeyNumber[] = [
    {
      label: t.dashboard.stats.sprayToday,
      value: sprayWeek.find((day) => day.date === today)?.jobs ?? 0,
      href: `${path}?day=${today}`,
      tone: "highlight",
    },
    { label: p.toConfirm, value: counts.requested, href: `${path}?status=requested` },
    { label: p.needsPilot, value: counts.confirmed, href: `${path}?status=confirmed` },
    {
      label: p.late,
      value: late,
      href: `${path}?status=late`,
      tone: late > 0 ? "warn" : undefined,
    },
    {
      label: p.acresThisWeek,
      value: new Intl.NumberFormat(locale === "hi" ? "hi-IN" : "en-IN", {
        maximumFractionDigits: 1,
      }).format(acres),
      href: path,
    },
  ];
  const card = { canManage: isManager(context), today, locale, t };

  return (
    <>
      <KeyNumbers items={numbers} label={t.dashboard.summary} />
      <FilterBar
        // Fresh fields whenever the address changes.
        key={JSON.stringify(filter)}
        action={path}
        day={filter.day}
        query={filter.q ?? ""}
        selects={selects}
        labels={{ search: p.search, submit: t.farmers.searchSubmit }}
      />
      {searching ? null : (
        <WeekStrip
          days={days}
          selected={selected}
          bookings={planned}
          hrefs={{
            day: dayHref,
            previous: dayHref(addDays(selected, -7)),
            next: dayHref(addDays(selected, 7)),
            today: dayHref(today),
          }}
          {...card}
        />
      )}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_330px] lg:items-start">
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-1">
            <h2 className="text-xl tracking-[-0.02em] text-olive-950">
              {found ? p.results : longDay(selected, locale)}
            </h2>
            {narrowed ? (
              <Link
                href={path}
                scroll={false}
                className={buttonClass({ variant: "secondary", size: "sm" })}
              >
                {p.clear}
              </Link>
            ) : ofDay.length > 0 ? (
              <span className="text-sm text-ink-muted tabular-nums">
                {formatAcres(
                  ofDay.reduce((sum, booking) => sum + booking.totalAcres, 0),
                  locale,
                  t.bookings
                )}
              </span>
            ) : null}
          </div>
          {found ? (
            found.bookings.length === 0 ? (
              <EmptyState icon={<TrayIcon className="size-7" />} text={p.noResults} />
            ) : (
              <>
                {found.limited ? (
                  <p className="px-1 text-sm text-ink-muted">
                    {format(p.limited, { count: found.bookings.length })}
                  </p>
                ) : null}
                <CardGroups
                  // The search already sorted the days.
                  groups={[...new Set(found.bookings.map((item) => item.preferredDate))].map(
                    (date) => ({
                      key: date,
                      title: longDay(date, locale),
                      bookings: found.bookings.filter((item) => item.preferredDate === date),
                    })
                  )}
                  showSlot
                  {...card}
                />
              </>
            )
          ) : ofDay.length === 0 ? (
            <div className="space-y-4 rounded-card bg-surface p-6 text-ink-muted shadow-raised">
              <p>{narrowed ? p.noResults : p.dayNone}</p>
              {next && !narrowed ? (
                <Link
                  href={dayHref(next)}
                  scroll={false}
                  className={buttonClass({ variant: "secondary", size: "sm" })}
                >
                  {format(p.nextDay, { date: formatBookingDay(next, locale) })}
                </Link>
              ) : null}
            </div>
          ) : (
            <CardGroups
              groups={groupBookings(ofDay, (booking) => booking.slot?.start ?? null).map(
                (group) => ({
                  key: group.key?.slice(0, 5).replace(":", "") ?? "none",
                  title: group.bookings[0].slot?.label ?? p.noSlot,
                  bookings: group.bookings,
                })
              )}
              {...card}
            />
          )}
        </div>
        <WaitingPanel bookings={active} {...card} />
      </div>
    </>
  );
}

export default async function BookingsPage({
  searchParams,
}: PageProps<"/[lang]/dashboard/bookings">) {
  const { locale, t } = await getDictionary();

  return (
    <Page width="wide">
      <PageHeader
        large
        title={t.bookings.title}
        action={
          <Link href={withLocale(locale, "/dashboard/bookings/new")} className={buttonClass()}>
            <PlusIcon weight="bold" className="size-4" aria-hidden />
            {t.bookings.plan.newBooking}
          </Link>
        }
      />
      <Suspense fallback={<PageSkeleton />}>
        <Planner searchParams={searchParams} t={t} locale={locale} />
      </Suspense>
    </Page>
  );
}
