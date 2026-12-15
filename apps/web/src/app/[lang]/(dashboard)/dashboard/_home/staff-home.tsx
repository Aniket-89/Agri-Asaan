import Link from "next/link";
import { Suspense } from "react";
import {
  CheckCircleIcon,
  ClipboardTextIcon,
  DroneIcon,
  PlantIcon,
  TrayIcon,
  UsersIcon,
} from "@phosphor-icons/react/dist/ssr";

import {
  Badge,
  buttonClass,
  Panel,
  QueueList,
  SectionHeading,
  Skeleton,
  type BadgeTone,
} from "@/components/ui";
import { format, withLocale, type Dictionary, type Locale } from "@/lib/i18n";
import {
  bookingDateWindow,
  bookingTasks,
  countByStatus,
  listActiveBookings,
  loadSprayWeek,
  OPEN_BOOKING_STATUSES,
  type BookingListItem,
  type BookingTask,
  type DayWork,
} from "@/modules/bookings";
import {
  BookingStatusBadge,
  formatAcres,
  formatBookingDay,
} from "@/modules/bookings/components/booking-ui";
import { loadCropWatch, loadPixelCells, type CropWatch } from "@/modules/crop-monitoring";
import { HealthGauge } from "@/modules/crop-monitoring/components/health-gauge";
import { WatchedFieldCard } from "@/modules/crop-monitoring/components/watched-field-card";
import { listFieldSummaries } from "@/modules/fields";
import type { ActiveMembershipContext } from "@/modules/organizations";
import { SkyNow } from "@/modules/weather/components/sky-now";
import { GLASS } from "@/modules/crop-monitoring/components/glass";

import { NeedsYouList, type TaskRow } from "./needs-you-list";
import { SprayWeek } from "./spray-week";
import { StatTiles, type Stat } from "./stat-tiles";

const QUEUE_LIMIT = 6;
const WATCH_LIMIT = 4;

const TASK_TONES: Record<BookingTask, BadgeTone> = {
  review: "sun",
  assign: "sky",
  verify: "leaf",
  late: "ember",
};

type HomeProps = { context: ActiveMembershipContext; locale: Locale; t: Dictionary };

// Home for admins and mitras: the numbers, the bookings to act on (or, for a
// mitra, to follow), and the fields worth a look.
export async function StaffHome({
  context,
  locale,
  t,
  cropMonitoring,
}: HomeProps & { cropMonitoring: boolean }) {
  const now = new Date();
  const today = bookingDateWindow(now).min;
  const [active, week, watch] = await Promise.all([
    listActiveBookings(context),
    loadSprayWeek(context, today),
    cropMonitoring ? loadCropWatch(context, now) : null,
  ]);
  const bookings = active ?? [];
  const isAdmin = context.role !== "mitra";

  return (
    <>
      <StatTiles
        label={t.dashboard.summary}
        stats={[
          sprayStat(
            week.find((day) => day.date === today),
            locale,
            t
          ),
          ...(isAdmin
            ? // Jobs to verify are also in the queue, with their own filter, so
              // that tile gives way to the fields one.
              adminStats(bookings, today, locale, t).slice(0, watch ? 2 : 3)
            : mitraStats(bookings, today, locale, t)),
          ...(watch ? [watchStat(watch, t)] : []),
        ]}
      />
      <div
        className={`grid grid-cols-1 gap-3 sm:gap-4 ${watch ? "lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px]" : ""}`}
      >
        {isAdmin ? (
          <NeedsYou bookings={bookings} today={today} locale={locale} t={t} />
        ) : (
          <OpenBookings
            bookings={bookings}
            href="/dashboard/bookings"
            labels={t.dashboard.openBookings}
            locale={locale}
            t={t}
          />
        )}
        {watch ? <CropHealthPanel watch={watch} t={t} /> : null}
      </div>
      {/* The week chart stays narrow so its seven days sit close together;
          the field photo beside it takes the rest of the row. */}
      <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-[minmax(0,520px)_minmax(0,1fr)]">
        <SprayWeek week={week} today={today} locale={locale} t={t} />
        {watch && watch.watched.length > 0 ? (
          <div id="fields-to-look-at" className="scroll-mt-20">
            <WatchedFields
              entries={watch.watched.slice(0, 1)}
              context={context}
              locale={locale}
              t={t}
            />
          </div>
        ) : null}
      </div>
      {watch && watch.watched.length > 1 ? (
        <section aria-labelledby="more-fields-heading" className="space-y-3">
          <SectionHeading id="more-fields-heading" title={t.dashboard.cropWatch.listHeading} />
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            <WatchedFields
              entries={watch.watched.slice(1, WATCH_LIMIT)}
              context={context}
              locale={locale}
              t={t}
            />
          </div>
          {watch.watched.length > WATCH_LIMIT ? (
            <p className="text-[13px] text-ink-muted">
              {format(t.dashboard.cropWatch.more, { count: watch.watched.length - WATCH_LIMIT })}
            </p>
          ) : null}
        </section>
      ) : null}
    </>
  );
}

function sprayStat(day: DayWork | undefined, locale: Locale, t: Dictionary): Stat {
  const { stats, statNotes } = t.dashboard;
  const base = {
    label: stats.sprayToday,
    icon: <DroneIcon aria-hidden />,
    href: withLocale(locale, "/dashboard/bookings"),
  };
  if (!day || day.jobs === 0) {
    return { ...base, value: 0, note: { text: statNotes.sprayNone, tone: "plain" } };
  }
  return {
    ...base,
    value: day.jobs,
    progress: { done: day.jobsDone, total: day.jobs },
    note: {
      text: format(statNotes.sprayDone, {
        done: day.jobsDone,
        count: day.jobs,
        acres: formatAcres(day.acresDone + day.acresLeft, locale, t.bookings),
      }),
      tone: "plain",
    },
  };
}

const pastDate = (bookings: BookingListItem[], today: string) =>
  bookings.filter((booking) => booking.preferredDate < today).length;

function adminStats(
  bookings: BookingListItem[],
  today: string,
  locale: Locale,
  t: Dictionary
): Stat[] {
  const { stats, statNotes } = t.dashboard;
  const icons = {
    requested: <ClipboardTextIcon aria-hidden />,
    confirmed: <UsersIcon aria-hidden />,
    completed: <CheckCircleIcon aria-hidden />,
  };
  const plain = { requested: null, confirmed: statNotes.assign, completed: statNotes.verify };
  return (["requested", "confirmed", "completed"] as const).map((status) => {
    const matching = bookings.filter((booking) => booking.status === status);
    // A finished job is past its date as a matter of course.
    const late = status === "completed" ? 0 : pastDate(matching, today);
    const text = plain[status];
    return {
      label: stats[status],
      icon: icons[status],
      value: matching.length,
      href: withLocale(locale, `/dashboard/bookings?status=${status}`),
      note:
        matching.length === 0
          ? { text: statNotes.clear, tone: "good" }
          : late > 0
            ? { text: format(statNotes.late, { count: late }), tone: "warn" }
            : text
              ? { text, tone: "plain" }
              : undefined,
    };
  });
}

function mitraStats(
  bookings: BookingListItem[],
  today: string,
  locale: Locale,
  t: Dictionary
): Stat[] {
  const { stats, statNotes } = t.dashboard;
  const open = bookings.filter((booking) => OPEN_BOOKING_STATUSES.includes(booking.status));
  const late = pastDate(open, today);
  return [
    {
      label: stats.requested,
      icon: <ClipboardTextIcon aria-hidden />,
      value: countByStatus(bookings).requested,
      href: withLocale(locale, "/dashboard/bookings?status=requested"),
    },
    {
      label: stats.open,
      icon: <TrayIcon aria-hidden />,
      value: open.length,
      href: withLocale(locale, "/dashboard/bookings"),
      note: late > 0 ? { text: format(statNotes.late, { count: late }), tone: "warn" } : undefined,
    },
  ];
}

function watchStat(watch: CropWatch, t: Dictionary): Stat {
  return {
    label: t.dashboard.stats.fields,
    icon: <PlantIcon aria-hidden />,
    value: watch.watched.length,
    dark: true,
    href: watch.watched.length > 0 ? "#fields-to-look-at" : undefined,
    note: {
      text: format(t.dashboard.statNotes.fieldsRead, { count: watch.readCount }),
      tone: "plain",
    },
  };
}

function NeedsYou({
  bookings,
  today,
  locale,
  t,
}: {
  bookings: BookingListItem[];
  today: string;
  locale: Locale;
  t: Dictionary;
}) {
  const n = t.dashboard.needsYou;
  const rows = bookingTasks(bookings, today).map(({ booking, task }): TaskRow => {
    // A finished job is past its date as a matter of course.
    const late = booking.preferredDate < today && task !== "verify";
    return {
      key: booking.id,
      href: withLocale(locale, `/dashboard/bookings/${booking.id}`),
      filters: late && task !== "late" ? [task, "late"] : [task],
      title: booking.farmerName,
      detail: [
        formatAcres(booking.totalAcres, locale, t.bookings),
        booking.serviceType === "spray" ? null : t.bookings.serviceTypes[booking.serviceType],
        booking.villageName,
      ]
        .filter(Boolean)
        .join(", "),
      badge: <Badge tone={late ? "ember" : TASK_TONES[task]}>{n.reasons[task]}</Badge>,
      when: formatBookingDay(booking.preferredDate, locale),
      late,
      action: n.actions[task],
    };
  });
  return (
    <NeedsYouList
      rows={rows}
      labels={n}
      footer={<AllBookings href="/dashboard/bookings" locale={locale} t={t} />}
    />
  );
}

function AllBookings({ href, locale, t }: { href: string; locale: Locale; t: Dictionary }) {
  return (
    <Link href={withLocale(locale, href)} className={buttonClass({ variant: "quiet", size: "sm" })}>
      {t.dashboard.allBookings}
    </Link>
  );
}

// Open bookings to follow, soonest first: a mitra's area, or a farmer's own.
export function OpenBookings({
  bookings,
  href,
  labels,
  showFarmer = true,
  locale,
  t,
}: {
  bookings: BookingListItem[];
  href: string;
  labels: { heading: string; none: string };
  showFarmer?: boolean;
  locale: Locale;
  t: Dictionary;
}) {
  const today = bookingDateWindow(new Date()).min;
  const open = bookings
    .filter((booking) => OPEN_BOOKING_STATUSES.includes(booking.status))
    .sort((a, b) => a.preferredDate.localeCompare(b.preferredDate));
  return (
    <Panel
      id="open-bookings"
      title={labels.heading}
      className="h-full"
      action={<AllBookings href={href} locale={locale} t={t} />}
    >
      {open.length === 0 ? (
        <p className="text-sm text-ink-muted">{labels.none}</p>
      ) : (
        <QueueList
          items={open.slice(0, QUEUE_LIMIT).map((booking) => {
            const day = formatBookingDay(booking.preferredDate, locale);
            const service = t.bookings.serviceTypes[booking.serviceType];
            return {
              key: booking.id,
              href: withLocale(locale, `/dashboard/bookings/${booking.id}`),
              icon: showFarmer ? undefined : <DroneIcon />,
              title: showFarmer ? booking.farmerName : service,
              detail: [
                showFarmer ? service : null,
                formatAcres(booking.totalAcres, locale, t.bookings),
              ]
                .filter(Boolean)
                .join(", "),
              badge: <BookingStatusBadge status={booking.status} t={t.bookings} />,
              when: day,
              late: booking.preferredDate < today,
            };
          })}
        />
      )}
    </Panel>
  );
}

// How the fields with a recent reading look.
function CropHealthPanel({ watch, t }: { watch: CropWatch; t: Dictionary }) {
  const c = t.dashboard.cropWatch;
  const status = t.cropHealth.status;
  return (
    <Panel id="crop-health" title={c.heading} className="flex h-full flex-col">
      {watch.readCount === 0 ? (
        <p className="text-sm text-ink-muted">{c.noReadings}</p>
      ) : (
        <HealthGauge
          parts={[
            {
              key: "good",
              amount: watch.counts.good,
              label: status.good,
              text: String(watch.counts.good),
            },
            {
              key: "watch",
              amount: watch.counts.look,
              label: status.watch,
              text: String(watch.counts.look),
            },
            {
              key: "stressed",
              amount: watch.counts.stressed,
              label: status.stressed,
              text: String(watch.counts.stressed),
            },
          ]}
          value={format(c.healthyCount, { good: watch.counts.good, count: watch.readCount })}
          caption={c.healthyLabel}
        />
      )}
    </Panel>
  );
}

type WatchedFieldsProps = HomeProps & { entries: CropWatch["watched"] };

// The readings come from stored files, so the rest of Home does not wait.
function WatchedFields(props: WatchedFieldsProps) {
  return (
    <Suspense
      fallback={props.entries.map((entry) => (
        <Skeleton key={entry.fieldId} className="h-full min-h-[320px] w-full" />
      ))}
    >
      <WatchedFieldCards {...props} />
    </Suspense>
  );
}

async function WatchedFieldCards({ entries, context, locale, t }: WatchedFieldsProps) {
  const [fields, pixels] = await Promise.all([
    listFieldSummaries(
      context,
      entries.map((entry) => entry.fieldId),
      locale
    ),
    Promise.all(entries.map((entry) => loadPixelCells(context, entry.latest))),
  ]);
  return entries.map((entry, index) => {
    const field = fields.get(entry.fieldId);
    return field ? (
      <WatchedFieldCard
        key={entry.fieldId}
        field={{ ...entry, ...field, pixels: pixels[index] }}
        locale={locale}
        t={t}
        weather={
          field.boundary ? (
            <Suspense fallback={null}>
              <SkyNow
                {...ringMiddle(field.boundary.coordinates[0])}
                className={`${GLASS} text-white`}
                t={t.weather.sky}
              />
            </Suspense>
          ) : undefined
        }
      />
    ) : null;
  });
}

// The middle of a field's boundary, near enough for the weather, which is
// looked up for a 10 km square anyway.
function ringMiddle(ring: readonly (readonly number[])[]): { latitude: number; longitude: number } {
  const points = ring.slice(0, -1);
  return {
    longitude: points.reduce((sum, [lng]) => sum + lng, 0) / points.length,
    latitude: points.reduce((sum, [, lat]) => sum + lat, 0) / points.length,
  };
}
