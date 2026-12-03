import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { z } from "zod";

import { IdentificationCardIcon, MapPinAreaIcon } from "@phosphor-icons/react/dist/ssr";

import { StatusBanner } from "@/components/shared/status-banner";
import { BackLink, Badge, Button, Page, PageSkeleton, Panel } from "@/components/ui";
import { format, withLocale, type Dictionary, type Locale } from "@/lib/i18n";
import { getDictionary } from "@/lib/i18n/dictionary";
import { getFleetScope } from "@/modules/drones";
import { FleetJobLists, FleetJobStats } from "@/modules/drones/components/fleet-jobs";
import { getActiveMembershipContext } from "@/modules/organizations";
import { getPilotDetail } from "@/modules/pilots";

import { setPilotAvailabilityAction } from "../../actions";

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
      {search.error ? <StatusBanner kind="error" text={f.errors[search.error]} /> : null}
      {search.status === "saved" ? <StatusBanner kind="success" text={f.saved} /> : null}

      <Panel>
        <div className="flex items-start gap-4">
          <span
            aria-hidden="true"
            className="flex size-14 shrink-0 items-center justify-center rounded-full bg-field text-xl font-semibold text-brand shadow-inset"
          >
            {pilot.name.trim().charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-[13px] text-ink-muted">{f.pilotTitle}</p>
            <h1 className="flex flex-wrap items-center gap-2 text-2xl font-bold tracking-tight text-ink">
              {pilot.name}
              {profile ? (
                <Badge tone={profile.isActive ? "leaf" : "neutral"}>
                  {profile.isActive ? f.available : f.unavailable}
                </Badge>
              ) : null}
            </h1>
            {profile ? (
              <>
                <p className="flex items-center gap-1.5 text-sm text-ink-muted">
                  <MapPinAreaIcon className="size-4 text-ink-faint" aria-hidden />
                  {profile.homeRegionName ?? f.noRegion}
                </p>
                <p className="flex items-center gap-1.5 text-sm text-ink-muted">
                  <IdentificationCardIcon className="size-4 text-ink-faint" aria-hidden />
                  {profile.licenseNumber
                    ? format(f.licenseShort, { number: profile.licenseNumber })
                    : f.noLicense}
                </p>
              </>
            ) : (
              <p className="text-sm text-ink-muted">{f.noProfile}</p>
            )}
          </div>
        </div>
        {profile?.canManage ? (
          <form action={setPilotAvailabilityAction} className="mt-4">
            <input type="hidden" name="userId" value={pilot.userId} />
            <input type="hidden" name="isActive" value={profile.isActive ? "false" : "true"} />
            <input type="hidden" name="returnTo" value="detail" />
            <Button variant="secondary">
              {profile.isActive ? f.markUnavailable : f.markAvailable}
            </Button>
          </form>
        ) : null}
      </Panel>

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
    <Page>
      <BackLink href={withLocale(locale, "/dashboard/fleet")}>{t.fleet.backToFleet}</BackLink>
      <Suspense fallback={<PageSkeleton />}>
        <PilotDetailContent params={params} searchParams={searchParams} locale={locale} t={t} />
      </Suspense>
    </Page>
  );
}
