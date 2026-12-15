import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { z } from "zod";

import { PlusIcon, UserCircleIcon } from "@phosphor-icons/react/dist/ssr";

import { ScrollToHash } from "@/components/shared/scroll-to-hash";
import { StatusBanner } from "@/components/shared/status-banner";
import { buttonClass, EmptyState, Page, PageHeader, PageSkeleton } from "@/components/ui";
import { withLocale, type Dictionary, type Locale } from "@/lib/i18n";
import { getDictionary } from "@/lib/i18n/dictionary";
import { getOwnFarmer } from "@/modules/bookings";
import { listCropOptions, listFarmerFields } from "@/modules/fields";
import { AddFieldForm } from "@/modules/fields/components/add-field-form";
import { indiaDate } from "@/modules/soil-tests";
import { SowingSection } from "@/modules/sowings/components/sowing-section";
import { getActiveMembershipContext, hasFeature } from "@/modules/organizations";

import { FieldCards } from "../_fields/field-cards";
import { addOwnFieldAction } from "./actions";

export const instant = false;

const searchSchema = z.object({
  status: z.enum(["fieldSaved"]).optional().catch(undefined),
  add: z.literal("1").optional().catch(undefined),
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
      <>
        <PageHeader large title={t.bookings.myFarmTitle} />
        <EmptyState icon={<UserCircleIcon className="size-7" />} text={t.bookings.noFarmerRecord} />
      </>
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

  // With no fields yet, or after a mistake, the form is the page's main task.
  const adding = search.add === "1" || search.fieldError !== undefined || fields.length === 0;
  const pageHref = withLocale(locale, "/dashboard/my-farm");

  return (
    <>
      <PageHeader
        large
        title={t.bookings.myFarmTitle}
        action={
          adding ? null : (
            <Link href={`${pageHref}?add=1`} className={buttonClass()}>
              <PlusIcon weight="bold" className="size-4" aria-hidden />
              {t.fields.add}
            </Link>
          )
        }
      />
      {search.fieldError ? (
        <StatusBanner kind="error" text={t.farmers.errors[search.fieldError]} />
      ) : null}
      {search.status === "fieldSaved" ? (
        <StatusBanner kind="success" text={t.fields.saved} />
      ) : null}
      {adding ? (
        <AddFieldForm
          action={addOwnFieldAction}
          farmerId={farmerId}
          crops={crops}
          center={null}
          cancelHref={fields.length > 0 ? pageHref : undefined}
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
      ) : null}
      <section id="my-fields" aria-label={t.fields.heading} className="scroll-mt-20 space-y-5">
        {fields.length === 0 ? (
          <p className="text-ink-muted">{t.fields.none}</p>
        ) : (
          <FieldCards
            context={context}
            fields={fields}
            cropMonitoring={cropMonitoring}
            canDraw
            locale={locale}
            t={t}
          />
        )}
      </section>

      <ScrollToHash />
    </>
  );
}

export default async function MyFarmPage({ searchParams }: PageProps<"/[lang]/dashboard/my-farm">) {
  const { locale, t } = await getDictionary();

  return (
    <Page width="wide">
      <Suspense fallback={<PageSkeleton />}>
        <MyFarmContent searchParams={searchParams} t={t} locale={locale} />
      </Suspense>
    </Page>
  );
}
