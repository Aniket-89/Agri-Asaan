import Link from "next/link";
import {
  CalendarDotsIcon,
  CheckCircleIcon,
  DroneIcon,
  ListChecksIcon,
} from "@phosphor-icons/react/dist/ssr";

import { buttonClass, Panel, QueueList } from "@/components/ui";
import { withLocale, type Dictionary, type Locale } from "@/lib/i18n";
import { listMyJobs } from "@/modules/bookings";
import { formatAcres, formatBookingDay } from "@/modules/bookings/components/booking-ui";
import type { ActiveMembershipContext } from "@/modules/organizations";

import { StatTiles } from "./stat-tiles";

const JOB_LIMIT = 5;

// Home for pilots: job counts and the next few jobs.
export async function PilotHome({
  context,
  locale,
  t,
}: {
  context: ActiveMembershipContext;
  locale: Locale;
  t: Dictionary;
}) {
  const jobs = await listMyJobs(context, locale);
  if (!jobs) {
    return null;
  }
  const { stats, nextJobs } = t.dashboard;
  const tab = (name: string) => withLocale(locale, `/dashboard/my-jobs?tab=${name}`);
  const next = [
    ...jobs.today.map((job) => ({ job, tab: "today" })),
    ...jobs.upcoming.map((job) => ({ job, tab: "upcoming" })),
  ].slice(0, JOB_LIMIT);

  return (
    <>
      <StatTiles
        label={t.dashboard.summary}
        stats={[
          {
            label: stats.today,
            icon: <DroneIcon aria-hidden />,
            value: jobs.today.length,
            href: tab("today"),
          },
          {
            label: stats.upcoming,
            icon: <CalendarDotsIcon aria-hidden />,
            value: jobs.upcoming.length,
            href: tab("upcoming"),
          },
          {
            label: stats.done,
            icon: <CheckCircleIcon aria-hidden />,
            value: jobs.completed.length,
            href: tab("completed"),
          },
        ]}
      />
      <Panel
        id="next-jobs"
        title={nextJobs.heading}
        icon={<ListChecksIcon aria-hidden />}
        action={
          <Link
            href={withLocale(locale, "/dashboard/my-jobs")}
            className={buttonClass({ variant: "quiet", size: "sm" })}
          >
            {nextJobs.all}
          </Link>
        }
      >
        {next.length === 0 ? (
          <p className="text-sm text-ink-muted">{nextJobs.none}</p>
        ) : (
          <QueueList
            items={next.map(({ job, tab: group }) => ({
              key: job.bookingId,
              href: tab(group),
              title: job.farmerName,
              detail: [
                formatAcres(job.totalAcres, locale, t.bookings),
                job.villageName,
                job.slotLabel,
              ]
                .filter(Boolean)
                .join(", "),
              when: group === "today" ? t.dashboard.today : formatBookingDay(job.date, locale),
            }))}
          />
        )}
      </Panel>
    </>
  );
}
