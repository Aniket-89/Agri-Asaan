import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { z } from "zod";

import Link from "next/link";
import {
  EnvelopeSimpleIcon,
  MapPinAreaIcon,
  PlusIcon,
  UserPlusIcon,
} from "@phosphor-icons/react/dist/ssr";

import { ScrollToHash } from "@/components/shared/scroll-to-hash";
import { StatusBanner } from "@/components/shared/status-banner";
import {
  Button,
  buttonClass,
  controlClass,
  EmptyState,
  Field,
  Page,
  PageHeader,
  PageSkeleton,
  Panel,
} from "@/components/ui";
import { withLocale, type Dictionary } from "@/lib/i18n";
import { getDictionary } from "@/lib/i18n/dictionary";
import { resolveActiveOrganization } from "@/modules/organizations";
import { listPlaces } from "@/modules/places";
import { getTerritoryOverview, type TerritoryOverview } from "@/modules/villages";
import { TerritoryRegionCard } from "@/modules/villages/components/territory-region-card";

import {
  addRegionDistrictAction,
  addRegionTehsilAction,
  assignMitraAction,
  assignRegionalAdminAction,
  createRegionAction,
  createVillageAction,
  inviteMitraAction,
  inviteRegionalAdminAction,
  removeMitraAction,
  removeRegionalAdminAction,
  removeRegionDistrictAction,
  removeRegionTehsilAction,
  setRegionRateAction,
} from "./actions";

export const instant = false;

const searchSchema = z.object({
  add: z.enum(["region", "admin", "mitra"]).optional().catch(undefined),
  status: z.enum(["saved", "invited", "invitedAdmin"]).optional().catch(undefined),
  error: z.enum(["forbidden", "duplicate", "invalid", "not_found"]).optional().catch(undefined),
  inviteError: z
    .enum(["forbidden", "email_in_use", "rate_limited", "invalid", "invite_failed"])
    .optional()
    .catch(undefined),
});

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.territory.title };
}

function StatusMessage({
  search,
  t,
}: {
  search: z.infer<typeof searchSchema>;
  t: Dictionary["territory"];
}) {
  if (search.error) {
    return <StatusBanner kind="error" text={t.errors[search.error]} />;
  }
  if (search.inviteError) {
    return <StatusBanner kind="error" text={t.inviteErrors[search.inviteError]} />;
  }
  if (search.status === "saved") {
    return <StatusBanner kind="success" text={t.saved} />;
  }
  if (search.status === "invited") {
    return <StatusBanner kind="success" text={t.invited} />;
  }
  if (search.status === "invitedAdmin") {
    return <StatusBanner kind="success" text={t.invitedAdmin} />;
  }
  return null;
}

// Organization admins create regional admin accounts by email invite
// (ADR 0020); the database re-checks the region belongs to their organization.
function InviteRegionalAdminForm({
  regions,
  cancelHref,
  t,
}: {
  regions: TerritoryOverview["regionalAdminInviteRegions"];
  cancelHref: string;
  t: Dictionary["territory"];
}) {
  return (
    <Panel
      id="invite-admin"
      title={t.inviteRegionalAdmin}
      className="max-w-3xl scroll-mt-20"
      action={
        <Link href={cancelHref} className="text-sm font-semibold text-brand">
          {t.cancel}
        </Link>
      }
    >
      <form action={inviteRegionalAdminAction} className="grid items-start gap-4 sm:grid-cols-2">
        <p className="flex gap-2 text-sm text-ink-muted sm:col-span-2">
          <EnvelopeSimpleIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
          {t.inviteRegionalAdminIntro}
        </p>
        <Field label={t.inviteName}>
          <input name="fullName" required minLength={2} maxLength={120} className={controlClass} />
        </Field>
        <Field label={t.inviteEmail}>
          <input
            name="email"
            type="email"
            required
            maxLength={320}
            autoComplete="off"
            className={controlClass}
          />
        </Field>
        <Field label={t.inviteRegion} className="sm:col-span-2">
          <select name="regionId" required defaultValue="" className={controlClass}>
            <option value="" disabled>
              {t.chooseRegion}
            </option>
            {regions.map((region) => (
              <option key={region.id} value={region.id}>
                {region.name}
              </option>
            ))}
          </select>
        </Field>
        <Button className="sm:col-span-2" block>
          {t.inviteSubmit}
        </Button>
      </form>
    </Panel>
  );
}

// Regional admins create mitra accounts by email invite (ADR 0019); the
// database re-checks that the village is in one of their regions.
function InviteMitraForm({
  villages,
  cancelHref,
  t,
}: {
  villages: TerritoryOverview["mitraInviteVillages"];
  cancelHref: string;
  t: Dictionary["territory"];
}) {
  const regionNames = [...new Set(villages.map((village) => village.regionName))];
  const options = (list: typeof villages) =>
    list.map((village) => (
      <option key={village.id} value={village.id}>
        {village.name}
      </option>
    ));

  return (
    <Panel
      id="invite-mitra"
      title={t.inviteMitra}
      className="max-w-3xl scroll-mt-20"
      action={
        <Link href={cancelHref} className="text-sm font-semibold text-brand">
          {t.cancel}
        </Link>
      }
    >
      <form action={inviteMitraAction} className="grid items-start gap-4 sm:grid-cols-2">
        <p className="flex gap-2 text-sm text-ink-muted sm:col-span-2">
          <EnvelopeSimpleIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
          {t.inviteMitraIntro}
        </p>
        <Field label={t.inviteName}>
          <input name="fullName" required minLength={2} maxLength={120} className={controlClass} />
        </Field>
        <Field label={t.inviteEmail}>
          <input
            name="email"
            type="email"
            required
            maxLength={320}
            autoComplete="off"
            className={controlClass}
          />
        </Field>
        <Field label={t.inviteVillage} className="sm:col-span-2">
          <select name="villageId" required defaultValue="" className={controlClass}>
            <option value="" disabled>
              {t.chooseVillage}
            </option>
            {regionNames.length > 1
              ? regionNames.map((regionName) => (
                  <optgroup key={regionName} label={regionName}>
                    {options(villages.filter((village) => village.regionName === regionName))}
                  </optgroup>
                ))
              : options(villages)}
          </select>
        </Field>
        <Button className="sm:col-span-2" block>
          {t.inviteSubmit}
        </Button>
      </form>
    </Panel>
  );
}

async function TerritoryContent({
  searchParams,
  t,
  locale,
}: {
  searchParams: PageProps<"/[lang]/dashboard/territory">["searchParams"];
  t: Dictionary["territory"];
  locale: Parameters<typeof withLocale>[0];
}) {
  await connection();
  const active = await resolveActiveOrganization();
  if (!active) {
    redirect(withLocale(locale, "/login"));
  }
  if (!active.membership) {
    redirect(withLocale(locale, "/dashboard"));
  }

  const overview = await getTerritoryOverview({
    supabase: active.supabase,
    organizationId: active.membership.organization_id,
    userId: active.user.id,
    role: active.membership.role,
  });
  if (!overview) {
    notFound();
  }

  // The full place list is only needed by organization admins editing coverage.
  const places = overview.canManageRegions ? await listPlaces(active.supabase) : null;
  const search = searchSchema.parse(await searchParams);

  const path = withLocale(locale, "/dashboard/territory");
  const canInviteAdmin = overview.regionalAdminInviteRegions.length > 0;
  const canInviteMitra = overview.mitraInviteVillages.length > 0;
  const adding = search.add;

  return (
    <>
      <PageHeader
        large
        title={t.title}
        description={t.intro}
        action={
          <div className="flex flex-wrap gap-2.5">
            {canInviteAdmin && adding !== "admin" ? (
              <Link
                href={`${path}?add=admin#invite-admin`}
                className={buttonClass({ variant: "secondary" })}
              >
                <UserPlusIcon className="size-4" aria-hidden />
                {t.inviteRegionalAdmin}
              </Link>
            ) : null}
            {canInviteMitra && adding !== "mitra" ? (
              <Link
                href={`${path}?add=mitra#invite-mitra`}
                className={buttonClass({
                  variant: overview.canManageRegions ? "secondary" : "primary",
                })}
              >
                <UserPlusIcon className="size-4" aria-hidden />
                {t.inviteMitra}
              </Link>
            ) : null}
            {overview.canManageRegions && adding !== "region" ? (
              <Link href={`${path}?add=region#add-region`} className={buttonClass()}>
                <PlusIcon weight="bold" className="size-4" aria-hidden />
                {t.addRegion}
              </Link>
            ) : null}
          </div>
        }
      />
      <StatusMessage search={search} t={t} />

      {overview.canManageRegions && (adding === "region" || overview.regions.length === 0) ? (
        <Panel
          id="add-region"
          title={t.addRegion}
          className="max-w-3xl scroll-mt-20"
          action={
            overview.regions.length > 0 ? (
              <Link href={path} className="text-sm font-semibold text-brand">
                {t.cancel}
              </Link>
            ) : null
          }
        >
          <form action={createRegionAction} className="flex gap-2">
            <label className="min-w-0 flex-1">
              <span className="sr-only">{t.regionName}</span>
              <input
                name="name"
                required
                maxLength={120}
                placeholder={t.regionName}
                className={controlClass}
              />
            </label>
            <Button className="shrink-0">{t.addRegion}</Button>
          </form>
        </Panel>
      ) : null}

      {/* An invite error comes back without ?add; organization admins invite
          regional admins and regional admins invite mitras, so it is clear which. */}
      {canInviteAdmin && (adding === "admin" || (search.inviteError && !canInviteMitra)) ? (
        <InviteRegionalAdminForm
          regions={overview.regionalAdminInviteRegions}
          cancelHref={path}
          t={t}
        />
      ) : null}
      {canInviteMitra && (adding === "mitra" || search.inviteError) ? (
        <InviteMitraForm villages={overview.mitraInviteVillages} cancelHref={path} t={t} />
      ) : null}

      {overview.regions.length === 0 ? (
        <EmptyState icon={<MapPinAreaIcon className="size-7" />} text={t.noRegions} />
      ) : null}

      {overview.regions.map((region) => (
        <TerritoryRegionCard
          key={region.id}
          region={region}
          overview={overview}
          places={places}
          t={t}
          actions={{
            createVillage: createVillageAction,
            assignRegionalAdmin: assignRegionalAdminAction,
            removeRegionalAdmin: removeRegionalAdminAction,
            assignMitra: assignMitraAction,
            removeMitra: removeMitraAction,
            addDistrict: addRegionDistrictAction,
            removeDistrict: removeRegionDistrictAction,
            addTehsil: addRegionTehsilAction,
            removeTehsil: removeRegionTehsilAction,
            setRate: setRegionRateAction,
          }}
        />
      ))}
      <ScrollToHash />
    </>
  );
}

export default async function TerritoryPage({
  searchParams,
}: PageProps<"/[lang]/dashboard/territory">) {
  const { locale, t } = await getDictionary();

  return (
    <Page width="wide">
      <Suspense fallback={<PageSkeleton />}>
        <TerritoryContent searchParams={searchParams} t={t.territory} locale={locale} />
      </Suspense>
    </Page>
  );
}
