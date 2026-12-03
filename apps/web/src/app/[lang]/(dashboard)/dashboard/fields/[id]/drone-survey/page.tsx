import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { z } from "zod";

import { BackLink, Page, PageHeader, PageSkeleton, Panel } from "@/components/ui";
import { format, withLocale, type Dictionary, type Locale } from "@/lib/i18n";
import { getDictionary } from "@/lib/i18n/dictionary";
import { DroneSurvey } from "@/modules/crop-monitoring/components/drone-survey";
import { listMyJobs } from "@/modules/bookings";
import { squareAroundPin } from "@/modules/crop-monitoring/drone-survey";
import { getActiveMembershipContext, hasFeature } from "@/modules/organizations";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.droneSurvey.heading };
}

async function DroneSurveyContent({
  params,
  t,
  locale,
}: {
  params: PageProps<"/[lang]/dashboard/fields/[id]/drone-survey">["params"];
  t: Dictionary;
  locale: Locale;
}) {
  await connection();
  const context = await getActiveMembershipContext();
  if (!context) {
    redirect(withLocale(locale, "/login"));
  }
  // Pilots only (ADR 0028). The field comes from the pilot's own jobs
  // (list_my_jobs), so a pilot can only open fields they are booked to spray.
  if (context.role !== "pilot" || !(await hasFeature(context, "crop_monitoring"))) {
    notFound();
  }
  const fieldId = z.uuid().safeParse((await params).id);
  if (!fieldId.success) {
    notFound();
  }
  const jobs = await listMyJobs(context, locale);
  const field = Object.values(jobs ?? {})
    .flat()
    .flatMap((job) => job.fields)
    .find((candidate) => candidate.fieldId === fieldId.data);
  if (!field) {
    notFound();
  }

  const d = t.droneSurvey;
  const c = t.cropHealth;
  const acres = new Intl.NumberFormat(locale === "hi" ? "hi-IN" : "en-IN", {
    maximumFractionDigits: 2,
  }).format(field.areaAcres);

  return (
    <>
      <BackLink href={withLocale(locale, "/dashboard/my-jobs")}>{d.back}</BackLink>
      <PageHeader
        title={format(d.title, { field: field.fieldName })}
        description={`${field.cropName}, ${format(t.fields.acres, { area: acres })}`}
      />
      <Panel>
        <DroneSurvey
          boundary={squareAroundPin(field.latitude, field.longitude, field.areaAcres)}
          acres={field.areaAcres}
          locale={locale}
          labels={{
            ...d,
            status: c.status,
            zones: c.zones,
            zoneRanges: c.zoneRanges,
            zoneShare: c.zoneShare,
            low: c.low,
            high: c.high,
            satellite: t.maps.satellite,
            streets: t.maps.streets,
          }}
        />
      </Panel>
    </>
  );
}

export default async function DroneSurveyPage({
  params,
}: PageProps<"/[lang]/dashboard/fields/[id]/drone-survey">) {
  const { locale, t } = await getDictionary();
  return (
    <Page>
      <Suspense fallback={<PageSkeleton />}>
        <DroneSurveyContent params={params} t={t} locale={locale} />
      </Suspense>
    </Page>
  );
}
