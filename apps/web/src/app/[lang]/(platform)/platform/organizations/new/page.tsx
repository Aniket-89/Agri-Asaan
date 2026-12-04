import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { z } from "zod";

import { StatusBanner } from "@/components/shared/status-banner";
import {
  BackLink,
  Button,
  buttonClass,
  controlClass,
  Field,
  Page,
  PageHeader,
  PageSkeleton,
} from "@/components/ui";
import { withLocale } from "@/lib/i18n";
import { getDictionary } from "@/lib/i18n/dictionary";
import { getPlatformContext } from "@/modules/platform";

import { provisionOrganizationAction } from "./actions";

export const instant = false;

const searchSchema = z.object({
  error: z.enum(["invalid_input", "provision_failed"]).optional().catch(undefined),
});

async function NewOrganization({
  searchParams,
}: {
  searchParams: PageProps<"/[lang]/platform/organizations/new">["searchParams"];
}) {
  await connection();
  const { locale, t } = await getDictionary();
  const p = t.platform;
  const n = p.newOrganization;
  const context = await getPlatformContext();
  const back = (
    <BackLink href={withLocale(locale, "/platform/organizations")}>{p.organization.back}</BackLink>
  );

  if (!context || !["platform_owner", "system_admin"].includes(context.role)) {
    return (
      <>
        {back}
        <StatusBanner kind="error" text={n.forbidden} />
      </>
    );
  }
  const { error } = searchSchema.parse(await searchParams);

  return (
    <>
      {back}
      <PageHeader title={n.heading} description={n.intro} />
      {error ? <StatusBanner kind="error" text={n.errors[error]} /> : null}
      <form
        action={provisionOrganizationAction}
        className="grid gap-4 rounded-[14px] bg-surface p-4 shadow-soft sm:grid-cols-2 sm:p-6"
      >
        <Field label={n.name}>
          <input className={controlClass} name="name" required minLength={2} maxLength={120} />
        </Field>
        <Field label={n.slug} hint={n.slugHint}>
          <input
            className={controlClass}
            name="slug"
            pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
            autoCapitalize="none"
            spellCheck={false}
            required
          />
        </Field>
        <Field label={n.type}>
          <select className={controlClass} name="organizationType" defaultValue="customer">
            <option value="customer">{p.orgTypes.customer}</option>
            <option value="agriasaan">{p.orgTypes.agriasaan}</option>
          </select>
        </Field>
        <Field label={n.adminEmail} hint={n.adminEmailHint}>
          <input
            className={controlClass}
            name="initialAdminEmail"
            type="email"
            autoComplete="off"
            maxLength={320}
            required
          />
        </Field>
        <Field label={n.brandName}>
          <input className={controlClass} name="brandName" maxLength={120} />
        </Field>
        <Field label={n.brandColor} hint={n.brandColorHint}>
          <input
            className={controlClass}
            name="brandPrimaryColor"
            pattern="#[0-9a-fA-F]{6}"
            placeholder="#414D3E"
            spellCheck={false}
          />
        </Field>
        <fieldset className="sm:col-span-2">
          <legend className="mb-2 text-[13px] font-semibold text-ink">{n.modules}</legend>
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
                  className="size-5 accent-brand"
                />
                <span className="font-medium text-ink">
                  {p.features[featureKey as keyof typeof p.features]}
                </span>
              </label>
            )
          )}
        </fieldset>
        <div className="flex flex-col-reverse gap-2 sm:col-span-2 sm:flex-row sm:justify-end">
          <Link
            className={buttonClass({ variant: "secondary" })}
            href={withLocale(locale, "/platform/organizations")}
          >
            {n.cancel}
          </Link>
          <Button>{n.submit}</Button>
        </div>
      </form>
    </>
  );
}

export default function NewOrganizationPage({
  searchParams,
}: PageProps<"/[lang]/platform/organizations/new">) {
  return (
    <Page width="narrow">
      <Suspense fallback={<PageSkeleton />}>
        <NewOrganization searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}
