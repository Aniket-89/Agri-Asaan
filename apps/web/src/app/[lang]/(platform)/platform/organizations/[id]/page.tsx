import { Suspense, type ReactNode } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { EyeIcon } from "@phosphor-icons/react/dist/ssr";
import { z } from "zod";

import { StatusBanner } from "@/components/shared/status-banner";
import { BackLink, Badge, Button, Page, PageHeader, PageSkeleton, Panel } from "@/components/ui";
import { withLocale } from "@/lib/i18n";
import { getDictionary } from "@/lib/i18n/dictionary";
import { getPlatformContext } from "@/modules/platform";

import { platformDate } from "../../platform-date";
import { updateOrganizationFeaturesAction } from "./actions";

export const instant = false;

const searchSchema = z.object({
  status: z.enum(["created", "features_updated", "features_failed"]).optional().catch(undefined),
});

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <dt className="text-sm text-ink-muted">{label}</dt>
      <dd className="min-w-0 text-right font-medium break-words text-ink">{children}</dd>
    </div>
  );
}

async function OrganizationDetails({
  params,
  searchParams,
}: PageProps<"/[lang]/platform/organizations/[id]">) {
  await connection();
  const { locale, t } = await getDictionary();
  const p = t.platform;
  const o = p.organization;
  const context = await getPlatformContext();
  const parsedId = z.uuid().safeParse((await params).id);

  if (!context) {
    return null;
  }
  if (!parsedId.success) {
    notFound();
  }
  const id = parsedId.data;
  const { status } = searchSchema.parse(await searchParams);

  // Cross-tenant reads by platform staff must be audited (ADR 0005). Fail
  // closed: tenant data is not shown if the access cannot be recorded.
  const { error: auditError } = await context.supabase.rpc("log_platform_tenant_access", {
    p_tenant_id: id,
    p_context: "organization_details",
  });
  if (auditError) {
    throw new Error("Unable to record platform access.");
  }

  const [{ data: organization }, { data: settings }, { data: features }] = await Promise.all([
    context.supabase
      .from("organizations")
      .select("id, name, slug, organization_type, is_active, created_at")
      .eq("id", id)
      .maybeSingle(),
    context.supabase
      .from("organization_settings")
      .select("brand_name, brand_primary_color, default_locale, timezone")
      .eq("tenant_id", id)
      .maybeSingle(),
    context.supabase
      .from("organization_features")
      .select("feature_key, enabled")
      .eq("tenant_id", id),
  ]);

  const back = <BackLink href={withLocale(locale, "/platform/organizations")}>{o.back}</BackLink>;
  if (!organization) {
    return (
      <>
        {back}
        <StatusBanner kind="error" text={o.notFound} />
      </>
    );
  }

  const enabled = (features ?? []).filter((feature) => feature.enabled);
  const featureName = (key: string) => p.features[key as keyof typeof p.features] ?? key;
  const orgType =
    p.orgTypes[organization.organization_type as keyof typeof p.orgTypes] ??
    organization.organization_type;
  const localeName = (value: string | null | undefined) =>
    value === "hi" ? t.language.hi : value === "en" ? t.language.en : (value ?? o.notSet);

  return (
    <>
      {back}
      <PageHeader
        title={organization.name}
        description={
          <span className="inline-flex items-center gap-1.5 text-sm">
            <EyeIcon className="size-4 shrink-0" aria-hidden />
            {o.accessLogged}
          </span>
        }
        action={
          <span className="self-start sm:self-auto">
            <Badge tone={organization.is_active ? "leaf" : "neutral"}>
              {organization.is_active ? p.statuses.active : p.statuses.inactive}
            </Badge>
          </span>
        }
      />
      {status === "created" ? <StatusBanner kind="success" text={o.created} /> : null}
      {status === "features_updated" ? (
        <StatusBanner kind="success" text={o.featuresUpdated} />
      ) : null}
      {status === "features_failed" ? <StatusBanner kind="error" text={o.featuresFailed} /> : null}

      <div className="grid gap-4 md:grid-cols-2">
        <Panel title={o.details}>
          <dl className="divide-y divide-line">
            <Row label={o.slug}>/{organization.slug}</Row>
            <Row label={o.type}>{orgType}</Row>
            <Row label={o.createdOn}>{platformDate(organization.created_at, locale)}</Row>
          </dl>
        </Panel>

        <Panel title={o.branding}>
          <dl className="divide-y divide-line">
            <Row label={o.brandName}>{settings?.brand_name ?? o.notSet}</Row>
            <Row label={o.brandColor}>
              {settings?.brand_primary_color ? (
                <span className="inline-flex items-center gap-2">
                  <span
                    aria-hidden
                    className="size-5 rounded-md shadow-inset"
                    style={{ backgroundColor: settings.brand_primary_color }}
                  />
                  <span className="font-mono text-sm uppercase">
                    {settings.brand_primary_color}
                  </span>
                </span>
              ) : (
                o.notSet
              )}
            </Row>
            <Row label={o.locale}>{localeName(settings?.default_locale)}</Row>
            <Row label={o.timezone}>{settings?.timezone ?? o.notSet}</Row>
          </dl>
        </Panel>
      </div>

      <Panel title={o.modules}>
        <form action={updateOrganizationFeaturesAction} className="space-y-4">
          <input type="hidden" name="organizationId" value={organization.id} />
          <fieldset className="grid gap-2 sm:grid-cols-2">
            <legend className="sr-only">{o.modules}</legend>
            {["crop_monitoring", "drone_spraying", "drone_scan", "farmer_self_registration"].map(
              (featureKey) => (
                <label
                  key={featureKey}
                  className="flex min-h-12 items-center gap-3 rounded-[10px] bg-field px-4 shadow-inset"
                >
                  <input
                    type="checkbox"
                    name="enabledFeatures"
                    value={featureKey}
                    defaultChecked={enabled.some((feature) => feature.feature_key === featureKey)}
                    className="size-5 accent-brand"
                  />
                  <span className="font-medium text-ink">
                    {p.features[featureKey as keyof typeof p.features]}
                  </span>
                </label>
              )
            )}
          </fieldset>
          <Button variant="secondary">{o.saveModules}</Button>
        </form>
        {enabled.length === 0 ? (
          <p className="text-ink-muted">{o.none}</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {enabled.map((feature) => (
              <li key={feature.feature_key}>
                <Badge tone="leaf">{featureName(feature.feature_key)}</Badge>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}

export default function OrganizationDetailsPage(
  props: PageProps<"/[lang]/platform/organizations/[id]">
) {
  return (
    <Page width="wide">
      <Suspense fallback={<PageSkeleton />}>
        <OrganizationDetails {...props} />
      </Suspense>
    </Page>
  );
}
