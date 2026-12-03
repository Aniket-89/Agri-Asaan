import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { z } from "zod";

import { DroneIcon, MapPinAreaIcon } from "@phosphor-icons/react/dist/ssr";

import { StatusBanner } from "@/components/shared/status-banner";
import {
  BackLink,
  Badge,
  Button,
  controlClass,
  Page,
  PageSkeleton,
  Panel,
  type BadgeTone,
} from "@/components/ui";
import { withLocale, type Dictionary, type Locale } from "@/lib/i18n";
import { getDictionary } from "@/lib/i18n/dictionary";
import { DRONE_STATUSES, getDroneDetail, getFleetScope, type DroneStatus } from "@/modules/drones";
import { FleetJobLists, FleetJobStats } from "@/modules/drones/components/fleet-jobs";
import { getActiveMembershipContext } from "@/modules/organizations";

import { setDroneStatusAction } from "../../actions";

export const instant = false;

const searchSchema = z.object({
  status: z.enum(["saved"]).optional().catch(undefined),
  error: z.enum(["forbidden", "duplicate", "invalid", "not_found"]).optional().catch(undefined),
});

const DRONE_TONE: Record<DroneStatus, BadgeTone> = {
  active: "leaf",
  maintenance: "sun",
  retired: "neutral",
};

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.fleet.droneTitle };
}

async function DroneDetailContent({
  params,
  searchParams,
  locale,
  t,
}: {
  params: PageProps<"/[lang]/dashboard/fleet/drones/[id]">["params"];
  searchParams: PageProps<"/[lang]/dashboard/fleet/drones/[id]">["searchParams"];
  locale: Locale;
  t: Dictionary;
}) {
  await connection();
  const context = await getActiveMembershipContext();
  if (!context) {
    redirect(withLocale(locale, "/login"));
  }
  const droneId = z.uuid().safeParse((await params).id);
  const scope = await getFleetScope(context);
  if (!scope || !droneId.success) {
    notFound();
  }
  const [drone, search] = await Promise.all([
    getDroneDetail(context, scope, droneId.data, locale),
    searchParams.then((value) => searchSchema.parse(value)),
  ]);
  if (!drone) {
    notFound();
  }
  const f = t.fleet;

  return (
    <>
      {search.error ? <StatusBanner kind="error" text={f.errors[search.error]} /> : null}
      {search.status === "saved" ? <StatusBanner kind="success" text={f.saved} /> : null}

      <Panel>
        <div className="flex items-start gap-4">
          <span
            aria-hidden="true"
            className="flex size-14 shrink-0 items-center justify-center rounded-[14px] bg-field text-brand shadow-inset"
          >
            <DroneIcon className="size-7" />
          </span>
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-[13px] text-ink-muted">{f.droneTitle}</p>
            <h1 className="flex flex-wrap items-center gap-2 text-2xl font-bold tracking-wide text-ink">
              {drone.uid}
              <Badge tone={DRONE_TONE[drone.status]}>{f.statuses[drone.status]}</Badge>
            </h1>
            <p className="text-sm text-ink-muted">{drone.model}</p>
            <p className="flex items-center gap-1.5 text-sm text-ink-muted">
              <MapPinAreaIcon className="size-4 text-ink-faint" aria-hidden />
              {drone.homeRegionName ?? f.noRegion}
            </p>
          </div>
        </div>
        {drone.canManage ? (
          <form action={setDroneStatusAction} className="mt-4 flex gap-2">
            <input type="hidden" name="droneId" value={drone.id} />
            <input type="hidden" name="returnTo" value="detail" />
            <select
              name="status"
              defaultValue={drone.status}
              aria-label={`${f.droneStatus} ${drone.uid}`}
              className={`${controlClass} min-h-10 py-1.5 text-sm`}
            >
              {DRONE_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {f.statuses[status]}
                </option>
              ))}
            </select>
            <Button variant="secondary" size="sm" className="shrink-0">
              {f.updateStatus}
            </Button>
          </form>
        ) : null}
      </Panel>

      <FleetJobStats jobs={drone.jobs} locale={locale} t={t} />
      <FleetJobLists
        jobs={drone.jobs}
        counterpart={{ kind: "pilot", names: drone.pilotNames }}
        scopeNote={context.role === "regional_admin"}
        locale={locale}
        t={t}
      />
    </>
  );
}

export default async function DroneDetailPage({
  params,
  searchParams,
}: PageProps<"/[lang]/dashboard/fleet/drones/[id]">) {
  const { locale, t } = await getDictionary();
  return (
    <Page>
      <BackLink href={withLocale(locale, "/dashboard/fleet")}>{t.fleet.backToFleet}</BackLink>
      <Suspense fallback={<PageSkeleton />}>
        <DroneDetailContent params={params} searchParams={searchParams} locale={locale} t={t} />
      </Suspense>
    </Page>
  );
}
