import Link from "next/link";
import {
  CalendarCheckIcon,
  CaretRightIcon,
  FlagCheckeredIcon,
} from "@phosphor-icons/react/dist/ssr";

import { SectionHeading } from "@/components/ui";
import { format, withLocale, type Dictionary, type Locale } from "@/lib/i18n";
import {
  BookingStatusBadge,
  formatAcres,
  formatBookingDate,
} from "@/modules/bookings/components/booking-ui";

import type { FleetJob, FleetJobSummary } from "../fleet-jobs";

type Counterpart = { kind: "drone" } | { kind: "pilot"; names: Map<string, string> };

// Jobs completed and acres sprayed, side by side.
export function FleetJobStats({
  jobs,
  locale,
  t,
}: {
  jobs: FleetJobSummary;
  locale: Locale;
  t: Dictionary;
}) {
  const number = new Intl.NumberFormat(locale === "hi" ? "hi-IN" : "en-IN", {
    maximumFractionDigits: 2,
  });
  const stats = [
    { label: t.fleet.jobsCompleted, value: number.format(jobs.completedCount) },
    { label: t.fleet.acresSprayed, value: number.format(jobs.acresSprayed) },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3">
      {stats.map((stat) => (
        <div key={stat.label} className="rounded-[14px] bg-surface p-4 shadow-soft">
          <dt className="text-[13px] text-ink-muted">{stat.label}</dt>
          <dd className="mt-1 text-2xl font-semibold text-ink tabular-nums">{stat.value}</dd>
        </div>
      ))}
    </dl>
  );
}

// Upcoming and recent jobs of one pilot or drone. Each row opens the booking.
// "counterpart" is the other half of the assignment: the drone on a pilot's
// page, the pilot on a drone's page.
export function FleetJobLists({
  jobs,
  counterpart,
  scopeNote,
  locale,
  t,
}: {
  jobs: FleetJobSummary;
  counterpart: Counterpart;
  scopeNote: boolean;
  locale: Locale;
  t: Dictionary;
}) {
  const sections = [
    {
      id: "upcoming-jobs",
      title: t.fleet.upcomingJobs,
      icon: <CalendarCheckIcon className="size-5" aria-hidden />,
      list: jobs.upcoming,
      empty: t.fleet.noUpcomingJobs,
    },
    {
      id: "recent-jobs",
      title: t.fleet.recentJobs,
      icon: <FlagCheckeredIcon className="size-5" aria-hidden />,
      list: jobs.recent,
      empty: t.fleet.noRecentJobs,
    },
  ];
  return (
    <div className="space-y-6">
      {scopeNote ? <p className="text-[13px] text-ink-muted">{t.fleet.jobsScope}</p> : null}
      {sections.map((section) => (
        <section key={section.id} aria-labelledby={section.id} className="space-y-3">
          <SectionHeading id={section.id} title={section.title} />
          {section.list.length === 0 ? (
            <p className="text-ink-muted">{section.empty}</p>
          ) : (
            <ul className="space-y-2">
              {section.list.map((job) => (
                <li key={job.bookingId}>
                  <JobRow job={job} counterpart={counterpart} locale={locale} t={t} />
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}

function JobRow({
  job,
  counterpart,
  locale,
  t,
}: {
  job: FleetJob;
  counterpart: Counterpart;
  locale: Locale;
  t: Dictionary;
}) {
  const other =
    counterpart.kind === "drone"
      ? job.droneUid
        ? format(t.fleet.jobDrone, { uid: job.droneUid })
        : null
      : format(t.fleet.jobPilot, { name: counterpart.names.get(job.pilotUserId) || "—" });
  const acres = formatAcres(job.actualAcres ?? job.plannedAcres, locale, t.bookings);
  return (
    <Link
      href={withLocale(locale, `/dashboard/bookings/${job.bookingId}`)}
      className="flex items-center gap-3 rounded-[14px] bg-surface p-4 shadow-soft transition-shadow hover:shadow-raised focus-visible:ring-2 focus-visible:ring-brand/60 focus-visible:outline-none"
    >
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="font-semibold text-ink">
          {formatBookingDate(job.preferredDate, locale)}
          {job.slotLabel ? (
            <span className="font-normal text-ink-muted"> · {job.slotLabel}</span>
          ) : null}
        </p>
        <p className="truncate text-sm text-ink-muted">
          {[job.farmerName, job.place].filter(Boolean).join(", ") || "—"}
        </p>
        <p className="text-[13px] text-ink-faint tabular-nums">
          {[acres, other].filter(Boolean).join(" · ")}
        </p>
      </div>
      <BookingStatusBadge status={job.status} t={t.bookings} />
      <CaretRightIcon className="size-4 shrink-0 text-ink-faint" aria-hidden />
    </Link>
  );
}
