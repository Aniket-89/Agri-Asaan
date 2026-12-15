import Link from "next/link";
import {
  CalendarBlankIcon,
  DroneIcon,
  IdentificationCardIcon,
  MapPinAreaIcon,
} from "@phosphor-icons/react/dist/ssr";
import type { ReactNode } from "react";

import { AutoSubmitSelect } from "@/components/shared/auto-submit-select";
import { Badge, Button, type BadgeTone } from "@/components/ui";
import { format, withLocale, type Dictionary, type Locale } from "@/lib/i18n";
import { isLateBooking } from "@/modules/bookings";
import { formatBookingDate } from "@/modules/bookings/components/booking-ui";
import { DRONE_STATUSES, type DroneItem, type DroneStatus, type FleetJob } from "@/modules/drones";
import type { PilotItem } from "@/modules/pilots";

import { setDroneStatusAction, setPilotAvailabilityAction } from "../actions";

export const DRONE_TONE: Record<DroneStatus, BadgeTone> = {
  active: "leaf",
  maintenance: "sun",
  retired: "neutral",
};

// The frame both cards share: a tile, a heading that opens the page, the
// next job, and a control at the bottom that sits above the card's link.
function FleetCard({
  href,
  tile,
  title,
  badge,
  lines,
  jobs,
  control,
  today,
  locale,
  t,
}: {
  href: string;
  tile: ReactNode;
  title: string;
  badge: ReactNode;
  lines: ReactNode;
  // Assigned or in progress, soonest first.
  jobs: FleetJob[];
  control: ReactNode;
  today: string;
  locale: Locale;
  t: Dictionary;
}) {
  const next = jobs[0];
  return (
    <article className="relative flex h-full flex-col gap-4 rounded-card bg-surface p-4 shadow-raised transition hover:bg-olive-50">
      <div className="flex items-start gap-3.5">
        {tile}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
            <h3 className="text-base leading-snug font-semibold tracking-wide text-ink">
              <Link href={href} className="after:absolute after:inset-0 after:rounded-card">
                {title}
              </Link>
            </h3>
            {badge}
          </div>
          <div className="mt-1 space-y-0.5 text-[13px] text-ink-muted">{lines}</div>
        </div>
      </div>
      <div className="rounded-[14px] bg-field px-3.5 py-3">
        {next ? (
          <>
            <p className="flex items-center justify-between gap-2 text-[13px] text-ink-muted">
              <span>{t.fleet.nextJob}</span>
              <span className="tabular-nums">
                {jobs.length === 1
                  ? t.fleet.oneJobBooked
                  : format(t.fleet.jobsBooked, { count: jobs.length })}
              </span>
            </p>
            <p
              className={`mt-1 flex items-center gap-2 text-sm font-semibold tabular-nums ${
                isLateBooking(next, today) ? "text-ember-ink" : "text-ink"
              }`}
            >
              <CalendarBlankIcon className="size-4 shrink-0 text-ink-faint" aria-hidden />
              {[formatBookingDate(next.preferredDate, locale), next.slotLabel]
                .filter(Boolean)
                .join(", ")}
            </p>
            <p className="mt-0.5 truncate pl-6 text-[13px] text-ink-muted">
              {[next.farmerName, next.place].filter(Boolean).join(", ")}
            </p>
          </>
        ) : (
          <p className="text-[13px] text-ink-muted">{t.fleet.noJobsBooked}</p>
        )}
      </div>
      {control ? <div className="relative z-10 mt-auto">{control}</div> : null}
    </article>
  );
}

export function DroneCard({
  drone,
  jobs,
  today,
  locale,
  t,
}: {
  drone: DroneItem;
  jobs: FleetJob[];
  today: string;
  locale: Locale;
  t: Dictionary;
}) {
  const f = t.fleet;
  return (
    <FleetCard
      href={withLocale(locale, `/dashboard/fleet/drones/${drone.id}`)}
      tile={
        <span
          aria-hidden
          className="flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-olive-950 text-highlight"
        >
          <DroneIcon className="size-6" />
        </span>
      }
      title={drone.uid}
      badge={<Badge tone={DRONE_TONE[drone.status]}>{f.statuses[drone.status]}</Badge>}
      lines={
        <>
          <p>{drone.model}</p>
          <p className="flex items-center gap-1.5">
            <MapPinAreaIcon className="size-3.5 text-ink-faint" aria-hidden />
            {drone.homeRegionName ?? f.noRegion}
          </p>
        </>
      }
      jobs={jobs}
      control={drone.canManage ? <DroneStatusForm drone={drone} t={f} /> : null}
      today={today}
      locale={locale}
      t={t}
    />
  );
}

// Change a drone's status: chosen from a menu, saved at once.
export function DroneStatusForm({
  drone,
  returnTo,
  t,
}: {
  drone: Pick<DroneItem, "id" | "uid" | "status">;
  returnTo?: "detail";
  t: Dictionary["fleet"];
}) {
  return (
    <form action={setDroneStatusAction} className="flex items-center gap-2">
      <input type="hidden" name="droneId" value={drone.id} />
      {returnTo ? <input type="hidden" name="returnTo" value={returnTo} /> : null}
      <AutoSubmitSelect
        name="status"
        defaultValue={drone.status}
        aria-label={`${t.droneStatus} ${drone.uid}`}
        className="min-h-10 w-full cursor-pointer rounded-full border border-line bg-surface px-4 text-[16px] font-medium text-ink focus:ring-2 focus:ring-brand/50 focus:outline-none lg:min-h-9 lg:text-[13px]"
      >
        {DRONE_STATUSES.map((status) => (
          <option key={status} value={status}>
            {t.statuses[status]}
          </option>
        ))}
      </AutoSubmitSelect>
      <noscript>
        <Button variant="secondary" size="sm">
          {t.updateStatus}
        </Button>
      </noscript>
    </form>
  );
}

export function PilotCard({
  pilot,
  jobs,
  today,
  locale,
  t,
}: {
  pilot: PilotItem;
  jobs: FleetJob[];
  today: string;
  locale: Locale;
  t: Dictionary;
}) {
  const f = t.fleet;
  const profile = pilot.profile;
  return (
    <FleetCard
      href={withLocale(locale, `/dashboard/fleet/pilots/${pilot.userId}`)}
      tile={
        <span
          aria-hidden
          className="flex size-12 shrink-0 items-center justify-center rounded-full bg-sand text-lg font-semibold text-sand-ink"
        >
          {pilot.name.trim().charAt(0).toUpperCase()}
        </span>
      }
      title={pilot.name}
      badge={
        profile ? (
          <Badge tone={profile.isActive ? "leaf" : "neutral"}>
            {profile.isActive ? f.available : f.unavailable}
          </Badge>
        ) : null
      }
      lines={
        profile ? (
          <>
            <p className="flex items-center gap-1.5">
              <MapPinAreaIcon className="size-3.5 text-ink-faint" aria-hidden />
              {profile.homeRegionName ?? f.noRegion}
            </p>
            <p className="flex items-center gap-1.5">
              <IdentificationCardIcon className="size-3.5 text-ink-faint" aria-hidden />
              {profile.licenseNumber
                ? format(f.licenseShort, { number: profile.licenseNumber })
                : f.noLicense}
            </p>
          </>
        ) : (
          // Every invited pilot gets a profile; this only shows for accounts
          // created outside the invite flow.
          <p>{f.noProfile}</p>
        )
      }
      jobs={jobs}
      control={
        profile?.canManage ? (
          <AvailabilityForm userId={pilot.userId} isActive={profile.isActive} t={f} block />
        ) : null
      }
      today={today}
      locale={locale}
      t={t}
    />
  );
}

export function AvailabilityForm({
  userId,
  isActive,
  returnTo,
  block = false,
  t,
}: {
  userId: string;
  isActive: boolean;
  returnTo?: "detail";
  block?: boolean;
  t: Dictionary["fleet"];
}) {
  return (
    <form action={setPilotAvailabilityAction}>
      <input type="hidden" name="userId" value={userId} />
      <input type="hidden" name="isActive" value={isActive ? "false" : "true"} />
      {returnTo ? <input type="hidden" name="returnTo" value={returnTo} /> : null}
      <Button variant="secondary" size="sm" block={block}>
        {isActive ? t.markUnavailable : t.markAvailable}
      </Button>
    </form>
  );
}
