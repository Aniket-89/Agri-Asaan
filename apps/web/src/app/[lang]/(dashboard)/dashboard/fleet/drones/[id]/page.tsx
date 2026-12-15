import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { z } from "zod";

import { StatusBanner } from "@/components/shared/status-banner";
import { Badge, Page, PageHeader, PageSkeleton } from "@/components/ui";
import { withLocale, type Dictionary, type Locale } from "@/lib/i18n";
import { getDictionary } from "@/lib/i18n/dictionary";
import { getDroneDetail, getFleetScope } from "@/modules/drones";
import { FleetJobLists, FleetJobStats } from "@/modules/drones/components/fleet-jobs";
import { getActiveMembershipContext } from "@/modules/organizations";

import { DRONE_TONE, DroneStatusForm } from "../../_list/fleet-cards";

export const instant = false;

const searchSchema = z.object({
  status: z.enum(["saved"]).optional().catch(undefined),
  error: z.enum(["forbidden", "duplicate", "invalid", "not_found"]).optional().catch(undefined),
});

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
      <PageHeader
        large
        back={{ href: withLocale(locale, "/dashboard/fleet"), label: f.backToFleet }}
        title={drone.uid}
        description={[drone.model, drone.homeRegionName ?? f.noRegion].join(", ")}
        action={
          drone.canManage ? (
            <div className="w-56">
              <DroneStatusForm drone={drone} returnTo="detail" t={f} />
            </div>
          ) : (
            <Badge tone={DRONE_TONE[drone.status]}>{f.statuses[drone.status]}</Badge>
          )
        }
      />
      {search.error ? <StatusBanner kind="error" text={f.errors[search.error]} /> : null}
      {search.status === "saved" ? <StatusBanner kind="success" text={f.saved} /> : null}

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
    <Page width="wide">
      <Suspense fallback={<PageSkeleton />}>
        <DroneDetailContent params={params} searchParams={searchParams} locale={locale} t={t} />
      </Suspense>
    </Page>
  );
}
