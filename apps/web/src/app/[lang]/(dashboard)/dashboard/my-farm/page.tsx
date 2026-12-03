import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { z } from "zod";

import { PlantIcon, UserCircleIcon } from "@phosphor-icons/react/dist/ssr";

import { ScrollToHash } from "@/components/shared/scroll-to-hash";
import { StatusBanner } from "@/components/shared/status-banner";
import { EmptyState, Page, PageHeader, Panel, PageSkeleton } from "@/components/ui";
import { withLocale, type Dictionary, type Locale } from "@/lib/i18n";
import { getDictionary } from "@/lib/i18n/dictionary";
import { getOwnFarmer } from "@/modules/bookings";
import { formatAcres } from "@/modules/bookings/components/booking-ui";
import { listCropOptions, listFarmerFields } from "@/modules/fields";
import { AddFieldForm } from "@/modules/fields/components/add-field-form";
import { indiaDate } from "@/modules/soil-tests";
import { SowingSection } from "@/modules/sowings/components/sowing-section";
import { getActiveMembershipContext, hasFeature } from "@/modules/organizations";

import { addOwnFieldAction } from "./actions";

export const instant = false;

const searchSchema = z.object({
  status: z.enum(["fieldSaved"]).optional().catch(undefined),
  fieldError: z
    .enum(["forbidden", "duplicate", "invalid", "not_found"])
    .optional()
    .catch(undefined),
});

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.bookings.myFarmTitle };
}

async function MyFarmContent({
  searchParams,
  t,
  locale,
}: {
  searchParams: PageProps<"/[lang]/dashboard/my-farm">["searchParams"];
  t: Dictionary;
  locale: Locale;
}) {
  await connection();
  const context = await getActiveMembershipContext();
  if (!context) {
    redirect(withLocale(locale, "/login"));
  }
  if (context.role !== "farmer") {
    notFound();
  }

  const ownFarmer = await getOwnFarmer(context);
  if (!ownFarmer) {
    return (
      <EmptyState icon={<UserCircleIcon className="size-7" />} text={t.bookings.noFarmerRecord} />
    );
  }

  const farmerId = ownFarmer.id;

  // The farmer reads their own fields through the fields module; RLS limits
  // them to their linked record.
  const [fields, crops, search, cropMonitoring] = await Promise.all([
    listFarmerFields(context, farmerId, locale),
    listCropOptions(context, locale),
    searchParams.then((value) => searchSchema.parse(value)),
    hasFeature(context, "crop_monitoring"),
  ]);

  return (
    <>
      {search.fieldError ? (
        <StatusBanner kind="error" text={t.farmers.errors[search.fieldError]} />
      ) : null}
      {search.status === "fieldSaved" ? (
        <StatusBanner kind="success" text={t.fields.saved} />
      ) : null}
      <Panel id="my-fields" title={t.fields.heading} icon={<PlantIcon className="size-5" />}>
        <div className="space-y-3">
          {fields.length === 0 ? <p className="text-ink-muted">{t.fields.none}</p> : null}
          <ul className="grid gap-2 sm:grid-cols-2">
            {fields.map((field) => (
              <li
                key={field.id}
                className="flex items-center gap-3 rounded-[10px] bg-canvas px-4 py-3"
              >
                <span
                  aria-hidden="true"
                  className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-field text-leaf shadow-inset"
                >
                  <PlantIcon className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-ink">{field.name}</span>
                  <span className="block text-sm text-ink-muted">
                    {field.cropName}, {formatAcres(field.areaAcres, locale, t.bookings)}
                  </span>
                  <Link
                    href={withLocale(
                      locale,
                      field.boundary || !cropMonitoring
                        ? `/dashboard/fields/${field.id}`
                        : `/dashboard/fields/${field.id}/boundary`
                    )}
                    className="text-sm font-semibold text-brand underline-offset-2 hover:underline"
                  >
                    {!cropMonitoring
                      ? t.fields.openField
                      : field.boundary
                        ? t.cropHealth.view
                        : t.cropHealth.addBoundary}
                  </Link>
                </span>
              </li>
            ))}
          </ul>
          <AddFieldForm
            action={addOwnFieldAction}
            farmerId={farmerId}
            crops={crops}
            center={null}
            open={fields.length === 0}
            extra={
              <SowingSection
                sowingId={crypto.randomUUID()}
                today={indiaDate(new Date())}
                t={t.sowings}
              />
            }
            locale={locale}
            t={t}
          />
        </div>
      </Panel>

      <ScrollToHash />
    </>
  );
}

export default async function MyFarmPage({ searchParams }: PageProps<"/[lang]/dashboard/my-farm">) {
  const { locale, t } = await getDictionary();

  return (
    <Page>
      <PageHeader title={t.bookings.myFarmTitle} />
      <Suspense fallback={<PageSkeleton />}>
        <MyFarmContent searchParams={searchParams} t={t} locale={locale} />
      </Suspense>
    </Page>
  );
}
