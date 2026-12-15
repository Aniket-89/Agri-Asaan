import Link from "next/link";
import { CaretRightIcon } from "@phosphor-icons/react/dist/ssr";

import { Panel } from "@/components/ui";
import { format, withLocale, type Dictionary, type Locale } from "@/lib/i18n";
import {
  BookingStatusBadge,
  formatAcres,
  formatBookingDate,
} from "@/modules/bookings/components/booking-ui";

import type { FleetJob, FleetJobSummary } from "../fleet-jobs";

type Counterpart = { kind: "drone" } | { kind: "pilot"; names: Map<string, string> };

// Jobs completed, acres sprayed and jobs still to fly, side by side.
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
    { label: t.fleet.jobsAhead, value: number.format(jobs.upcoming.length) },
    { label: t.fleet.jobsCompleted, value: number.format(jobs.completedCount) },
    { label: t.fleet.acresSprayed, value: number.format(jobs.acresSprayed) },
  ];
  return (
    <dl className="grid grid-cols-3 gap-2.5 sm:gap-4">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="flex flex-col justify-between gap-3 rounded-card bg-surface px-4 py-3.5 shadow-raised"
        >
          <dt className="text-[13px] leading-snug font-medium text-ink">{stat.label}</dt>
          <dd className="text-[30px] leading-none tracking-[-0.04em] text-ink tabular-nums">
            {stat.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

// Upcoming and recent jobs of one pilot or drone, side by side on computers.
// Each row opens the booking. "counterpart" is the other half of the
// assignment: the drone on a pilot's page, the pilot on a drone's page.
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
      list: jobs.upcoming,
      empty: t.fleet.noUpcomingJobs,
    },
    {
      id: "recent-jobs",
      title: t.fleet.recentJobs,
      list: jobs.recent,
      empty: t.fleet.noRecentJobs,
    },
  ];
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2 lg:items-start">
        {sections.map((section) => (
          <Panel key={section.id} id={section.id} title={section.title}>
            {section.list.length === 0 ? (
              <p className="text-sm text-ink-muted">{section.empty}</p>
            ) : (
              <ul className="divide-y divide-line">
                {section.list.map((job) => (
                  <li key={job.bookingId}>
                    <JobRow job={job} counterpart={counterpart} locale={locale} t={t} />
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        ))}
      </div>
      {scopeNote ? <p className="px-1 text-[13px] text-ink-muted">{t.fleet.jobsScope}</p> : null}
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
      className="-mx-1.5 my-1 flex items-center gap-3 rounded-control px-1.5 py-2.5 transition hover:bg-field"
    >
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="text-sm font-semibold text-ink">
          {formatBookingDate(job.preferredDate, locale)}
          {job.slotLabel ? (
            <span className="font-normal text-ink-muted">, {job.slotLabel}</span>
          ) : null}
        </p>
        <p className="truncate text-[13px] text-ink-muted">
          {[job.farmerName, job.place].filter(Boolean).join(", ") || "—"}
        </p>
        <p className="text-[13px] text-ink-faint tabular-nums">
          {[acres, other].filter(Boolean).join(", ")}
        </p>
      </div>
      <BookingStatusBadge status={job.status} t={t.bookings} />
      <CaretRightIcon className="size-4 shrink-0 text-ink-faint" aria-hidden />
    </Link>
  );
}
