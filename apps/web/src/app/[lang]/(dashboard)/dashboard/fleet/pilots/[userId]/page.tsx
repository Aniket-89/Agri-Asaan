import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { z } from "zod";

import { StatusBanner } from "@/components/shared/status-banner";
import { Badge, Page, PageHeader, PageSkeleton } from "@/components/ui";
import { format, withLocale, type Dictionary, type Locale } from "@/lib/i18n";
import { getDictionary } from "@/lib/i18n/dictionary";
import { getFleetScope } from "@/modules/drones";
import { FleetJobLists, FleetJobStats } from "@/modules/drones/components/fleet-jobs";
import { getActiveMembershipContext } from "@/modules/organizations";
import { getPilotDetail } from "@/modules/pilots";

import { AvailabilityForm } from "../../_list/fleet-cards";

export const instant = false;

const searchSchema = z.object({
  status: z.enum(["saved"]).optional().catch(undefined),
  error: z.enum(["forbidden", "duplicate", "invalid", "not_found"]).optional().catch(undefined),
});

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.fleet.pilotTitle };
}

async function PilotDetailContent({
  params,
  searchParams,
  locale,
  t,
}: {
  params: PageProps<"/[lang]/dashboard/fleet/pilots/[userId]">["params"];
  searchParams: PageProps<"/[lang]/dashboard/fleet/pilots/[userId]">["searchParams"];
  locale: Locale;
  t: Dictionary;
}) {
  await connection();
  const context = await getActiveMembershipContext();
  if (!context) {
    redirect(withLocale(locale, "/login"));
  }
  const userId = z.uuid().safeParse((await params).userId);
  const scope = await getFleetScope(context);
  if (!scope || !userId.success) {
    notFound();
  }
  const [pilot, search] = await Promise.all([
    getPilotDetail(context, scope, userId.data, locale),
    searchParams.then((value) => searchSchema.parse(value)),
  ]);
  if (!pilot) {
    notFound();
  }
  const f = t.fleet;
  const profile = pilot.profile;

  return (
    <>
      <PageHeader
        large
        back={{ href: withLocale(locale, "/dashboard/fleet"), label: f.backToFleet }}
        title={pilot.name}
        description={
          profile
            ? [
                profile.homeRegionName ?? f.noRegion,
                profile.licenseNumber
                  ? format(f.licenseShort, { number: profile.licenseNumber })
                  : f.noLicense,
              ].join(", ")
            : f.noProfile
        }
        action={
          profile ? (
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge tone={profile.isActive ? "leaf" : "neutral"}>
                {profile.isActive ? f.available : f.unavailable}
              </Badge>
              {profile.canManage ? (
                <AvailabilityForm
                  userId={pilot.userId}
                  isActive={profile.isActive}
                  returnTo="detail"
                  t={f}
                />
              ) : null}
            </div>
          ) : null
        }
      />
      {search.error ? <StatusBanner kind="error" text={f.errors[search.error]} /> : null}
      {search.status === "saved" ? <StatusBanner kind="success" text={f.saved} /> : null}

      <FleetJobStats jobs={pilot.jobs} locale={locale} t={t} />
      <FleetJobLists
        jobs={pilot.jobs}
        counterpart={{ kind: "drone" }}
        scopeNote={context.role === "regional_admin"}
        locale={locale}
        t={t}
      />
    </>
  );
}

export default async function PilotDetailPage({
  params,
  searchParams,
}: PageProps<"/[lang]/dashboard/fleet/pilots/[userId]">) {
  const { locale, t } = await getDictionary();
  return (
    <Page width="wide">
      <Suspense fallback={<PageSkeleton />}>
        <PilotDetailContent params={params} searchParams={searchParams} locale={locale} t={t} />
      </Suspense>
    </Page>
  );
}
