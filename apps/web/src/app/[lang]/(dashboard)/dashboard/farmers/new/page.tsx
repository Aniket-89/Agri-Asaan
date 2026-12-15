import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { z } from "zod";

import { MapPinAreaIcon, UserPlusIcon } from "@phosphor-icons/react/dist/ssr";

import { StatusBanner } from "@/components/shared/status-banner";
import {
  Button,
  controlClass,
  EmptyState,
  Field,
  Page,
  PageHeader,
  PageSkeleton,
  Panel,
} from "@/components/ui";
import { format, withLocale, type Dictionary, type Locale } from "@/lib/i18n";
import { getDictionary } from "@/lib/i18n/dictionary";
import { getOrganizationBranding } from "@/modules/branding";
import { canWorkWithFarmers, listRegistrationVillages } from "@/modules/farmers";
import { FarmerAddressFields } from "@/modules/farmers/components/farmer-signup-fields";
import { getActiveMembershipContext } from "@/modules/organizations";
import { listPlaces } from "@/modules/places";

import { registerFarmerAction } from "../actions";

export const instant = false;

const searchSchema = z.object({
  error: z.enum(["forbidden", "duplicate", "invalid", "not_found"]).optional().catch(undefined),
});

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.farmers.registerTitle };
}

async function RegistrationForm({
  searchParams,
  t,
  locale,
}: {
  searchParams: PageProps<"/[lang]/dashboard/farmers/new">["searchParams"];
  t: Dictionary;
  locale: Locale;
}) {
  await connection();
  const context = await getActiveMembershipContext();
  if (!context) {
    redirect(withLocale(locale, "/login"));
  }
  if (!canWorkWithFarmers(context.role)) {
    notFound();
  }

  const [villages, places, branding, search] = await Promise.all([
    listRegistrationVillages(context),
    listPlaces(context.supabase),
    getOrganizationBranding(context.supabase, context.organizationId),
    searchParams.then((params) => searchSchema.parse(params)),
  ]);
  const f = t.farmers;

  if (villages.length === 0) {
    return <EmptyState icon={<MapPinAreaIcon className="size-7" />} text={f.noVillages} />;
  }

  return (
    <>
      {search.error ? <StatusBanner kind="error" text={f.errors[search.error]} /> : null}
      <form
        action={registerFarmerAction}
        className="grid max-w-[1180px] grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start"
      >
        {/* Fresh id per rendered form: resubmitting the same form cannot create a duplicate. */}
        <input type="hidden" name="id" value={crypto.randomUUID()} />
        <div className="space-y-5">
          <Panel id="register-farmer" title={f.farmerHeading}>
            <div className="grid items-start gap-x-4 gap-y-5 sm:grid-cols-2">
              <Field label={f.fullName}>
                <input
                  name="fullName"
                  required
                  maxLength={120}
                  autoComplete="off"
                  className={controlClass}
                />
              </Field>
              <Field label={f.phone} hint={<span id="phone-hint">{f.phoneHint}</span>}>
                <input
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  required
                  autoComplete="off"
                  // Spaces, dashes and +91 are tidied up on the server.
                  pattern="\+?[0-9\s\-]{10,17}"
                  title={f.phoneHint}
                  aria-describedby="phone-hint"
                  className={controlClass}
                />
              </Field>
              <Field label={f.village} hint={f.villageHint} className="sm:col-span-2">
                <select
                  name="villageId"
                  required
                  defaultValue={villages.length === 1 ? villages[0].id : ""}
                  className={controlClass}
                >
                  <option value="" disabled>
                    {f.chooseVillage}
                  </option>
                  {villages.map((village) => (
                    <option key={village.id} value={village.id}>
                      {village.name}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </Panel>
          <Panel id="register-address" title={f.address}>
            <div className="grid items-start gap-x-4 gap-y-5 sm:grid-cols-2 xl:grid-cols-3">
              <FarmerAddressFields places={places} t={{ ...t.register, ...f.addressFields }} />
            </div>
          </Panel>
        </div>
        <Panel id="register-consent" title={f.consentHeading} className="lg:sticky lg:top-5">
          <div className="space-y-5">
            <label className="flex cursor-pointer items-start gap-3 rounded-[14px] bg-field p-4 transition hover:bg-olive-100 has-checked:bg-leaf-soft has-checked:ring-2 has-checked:ring-brand">
              <input
                name="consent"
                type="checkbox"
                required
                className="mt-0.5 size-5 shrink-0 accent-[var(--brand)]"
              />
              <span className="text-sm text-ink">
                {format(f.consent, { brand: branding.name })}
              </span>
            </label>
            <Button block icon={<UserPlusIcon className="size-5" aria-hidden />}>
              {f.submitRegistration}
            </Button>
          </div>
        </Panel>
      </form>
    </>
  );
}

export default async function RegisterFarmerPage({
  searchParams,
}: PageProps<"/[lang]/dashboard/farmers/new">) {
  const { locale, t } = await getDictionary();

  return (
    <Page width="wide">
      <PageHeader
        large
        back={{ href: withLocale(locale, "/dashboard/farmers"), label: t.farmers.backToFarmers }}
        title={t.farmers.registerTitle}
      />
      <Suspense fallback={<PageSkeleton />}>
        <RegistrationForm searchParams={searchParams} t={t} locale={locale} />
      </Suspense>
    </Page>
  );
}
