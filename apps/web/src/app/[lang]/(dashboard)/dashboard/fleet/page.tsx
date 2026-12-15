import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { z } from "zod";

import { EnvelopeSimpleIcon, PlusIcon, UserPlusIcon } from "@phosphor-icons/react/dist/ssr";

import { ScrollToHash } from "@/components/shared/scroll-to-hash";
import { StatusBanner } from "@/components/shared/status-banner";
import {
  Button,
  buttonClass,
  controlClass,
  Field,
  Page,
  PageHeader,
  PageSkeleton,
  Panel,
} from "@/components/ui";
import { format, withLocale, type Dictionary, type Locale } from "@/lib/i18n";
import { getDictionary } from "@/lib/i18n/dictionary";
import { bookingDateWindow } from "@/modules/bookings";
import {
  getFleetScope,
  listDrones,
  loadUpcomingFleetJobs,
  type FleetRegion,
} from "@/modules/drones";
import { getActiveMembershipContext } from "@/modules/organizations";
import { listPilots } from "@/modules/pilots";

import { DroneCard, PilotCard } from "./_list/fleet-cards";
import { addDroneAction, invitePilotAction } from "./actions";

export const instant = false;

const searchSchema = z.object({
  add: z.enum(["drone", "pilot"]).optional().catch(undefined),
  status: z.enum(["saved", "invited"]).optional().catch(undefined),
  inviteError: z
    .enum(["forbidden", "email_in_use", "rate_limited", "invalid", "invite_failed"])
    .optional()
    .catch(undefined),
  error: z.enum(["forbidden", "duplicate", "invalid", "not_found"]).optional().catch(undefined),
});

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.fleet.title };
}

function RegionSelect({
  regions,
  allowNone,
  t,
}: {
  regions: FleetRegion[];
  allowNone: boolean;
  t: Dictionary["fleet"];
}) {
  return (
    <select
      name="homeRegionId"
      required={!allowNone}
      defaultValue={allowNone ? "" : (regions[0]?.id ?? "")}
      className={controlClass}
    >
      {allowNone ? <option value="">{t.chooseRegion}</option> : null}
      {regions.map((region) => (
        <option key={region.id} value={region.id}>
          {region.name}
        </option>
      ))}
    </select>
  );
}

async function FleetContent({
  searchParams,
  t,
  locale,
}: {
  searchParams: PageProps<"/[lang]/dashboard/fleet">["searchParams"];
  t: Dictionary;
  locale: Locale;
}) {
  await connection();
  const context = await getActiveMembershipContext();
  if (!context) {
    redirect(withLocale(locale, "/login"));
  }
  const scope = await getFleetScope(context);
  if (!scope) {
    notFound();
  }

  const [drones, pilots, upcoming, search] = await Promise.all([
    listDrones(context, scope),
    listPilots(context, scope),
    loadUpcomingFleetJobs(context, locale),
    searchParams.then((value) => searchSchema.parse(value)),
  ]);
  const f = t.fleet;
  const canAddItems = scope.manageableRegions.length > 0 || scope.canAddWithoutRegion;
  // Pilot accounts are created only by regional admins, in their own regions,
  // through the invite (ADR 0012); the database enforces the same rule.
  const canCreatePilots = context.role === "regional_admin" && scope.manageableRegions.length > 0;
  const addingDrone = canAddItems && (search.add === "drone" || drones.length === 0);
  const invitingPilot =
    canCreatePilots && (search.add === "pilot" || search.inviteError !== undefined);
  const path = withLocale(locale, "/dashboard/fleet");
  const today = bookingDateWindow(new Date()).min;
  const grid = "grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2 xl:grid-cols-3";

  return (
    <>
      <PageHeader
        large
        title={f.title}
        action={
          <div className="flex flex-wrap gap-2.5">
            {canAddItems && !addingDrone ? (
              <Link
                href={`${path}?add=drone#add-drone`}
                className={buttonClass({ variant: canCreatePilots ? "secondary" : "primary" })}
              >
                <PlusIcon weight="bold" className="size-4" aria-hidden />
                {f.addDrone}
              </Link>
            ) : null}
            {canCreatePilots && !invitingPilot ? (
              <Link href={`${path}?add=pilot#invite-pilot`} className={buttonClass()}>
                <UserPlusIcon className="size-4" aria-hidden />
                {f.inviteHeading}
              </Link>
            ) : null}
          </div>
        }
      />

      {search.error ? <StatusBanner kind="error" text={f.errors[search.error]} /> : null}
      {search.status === "saved" ? <StatusBanner kind="success" text={f.saved} /> : null}
      {search.status === "invited" ? <StatusBanner kind="success" text={f.invited} /> : null}
      {search.inviteError ? (
        <StatusBanner kind="error" text={f.inviteErrors[search.inviteError]} />
      ) : null}

      {addingDrone ? (
        <Panel
          id="add-drone"
          title={f.addDrone}
          className="max-w-3xl scroll-mt-20"
          action={
            drones.length > 0 ? (
              <Link href={path} className="text-sm font-semibold text-brand">
                {t.fields.cancelAdd}
              </Link>
            ) : null
          }
        >
          <form action={addDroneAction} className="grid items-start gap-4 sm:grid-cols-2">
            <Field label={f.droneUid} hint={<span id="uid-hint">{f.droneUidHint}</span>}>
              <input
                name="uid"
                required
                maxLength={40}
                pattern="[A-Za-z0-9][A-Za-z0-9\-]{2,39}"
                autoCapitalize="characters"
                aria-describedby="uid-hint"
                className={controlClass}
              />
            </Field>
            <Field label={f.droneModel}>
              <input name="model" required maxLength={80} className={controlClass} />
            </Field>
            <Field label={f.homeRegion} className="sm:col-span-2">
              <RegionSelect
                regions={scope.manageableRegions}
                allowNone={scope.canAddWithoutRegion}
                t={f}
              />
            </Field>
            <Button className="sm:col-span-2" block>
              {f.addDrone}
            </Button>
          </form>
        </Panel>
      ) : null}

      {invitingPilot ? (
        <Panel
          id="invite-pilot"
          title={f.inviteHeading}
          className="max-w-3xl scroll-mt-20"
          action={
            <Link href={path} className="text-sm font-semibold text-brand">
              {t.fields.cancelAdd}
            </Link>
          }
        >
          <form action={invitePilotAction} className="grid items-start gap-4 sm:grid-cols-2">
            <p className="flex gap-2 text-sm text-ink-muted sm:col-span-2">
              <EnvelopeSimpleIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
              {f.inviteIntro}
            </p>
            <Field label={f.inviteName}>
              <input
                name="fullName"
                required
                minLength={2}
                maxLength={120}
                className={controlClass}
              />
            </Field>
            <Field label={f.inviteEmail}>
              <input
                name="email"
                type="email"
                required
                maxLength={320}
                autoComplete="off"
                className={controlClass}
              />
            </Field>
            <Field label={f.homeRegion}>
              <RegionSelect regions={scope.manageableRegions} allowNone={false} t={f} />
            </Field>
            <Field label={f.license}>
              <input name="licenseNumber" maxLength={40} className={controlClass} />
            </Field>
            <Button className="sm:col-span-2" block>
              {f.inviteSubmit}
            </Button>
          </form>
        </Panel>
      ) : null}

      <section id="drones" aria-labelledby="drones-heading" className="space-y-3">
        <div className="flex items-baseline justify-between gap-3 px-1 tabular-nums">
          <h2 id="drones-heading" className="text-[15px] font-semibold text-ink">
            {f.dronesHeading}
          </h2>
          <span className="text-[13px] text-ink-muted">
            {drones.length === 1 ? f.oneDrone : format(f.droneCount, { count: drones.length })}
          </span>
        </div>
        {drones.length === 0 ? (
          <p className="px-1 text-ink-muted">{f.noDrones}</p>
        ) : (
          <ul className={grid}>
            {drones.map((drone) => (
              <li key={drone.id}>
                <DroneCard
                  drone={drone}
                  jobs={upcoming.byDrone.get(drone.id) ?? []}
                  today={today}
                  locale={locale}
                  t={t}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section id="pilots" aria-labelledby="pilots-heading" className="space-y-3">
        <div className="flex items-baseline justify-between gap-3 px-1 tabular-nums">
          <h2 id="pilots-heading" className="text-[15px] font-semibold text-ink">
            {f.pilotsHeading}
          </h2>
          <span className="text-[13px] text-ink-muted">
            {pilots.length === 1 ? f.onePilot : format(f.pilotCount, { count: pilots.length })}
          </span>
        </div>
        {pilots.length === 0 ? (
          <p className="px-1 text-ink-muted">{f.noPilots}</p>
        ) : (
          <ul className={grid}>
            {pilots.map((pilot) => (
              <li key={pilot.userId}>
                <PilotCard
                  pilot={pilot}
                  jobs={upcoming.byPilot.get(pilot.userId) ?? []}
                  today={today}
                  locale={locale}
                  t={t}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
      <ScrollToHash />
    </>
  );
}

export default async function FleetPage({ searchParams }: PageProps<"/[lang]/dashboard/fleet">) {
  const { locale, t } = await getDictionary();

  return (
    <Page width="wide">
      <Suspense fallback={<PageSkeleton />}>
        <FleetContent searchParams={searchParams} t={t} locale={locale} />
      </Suspense>
    </Page>
  );
}
