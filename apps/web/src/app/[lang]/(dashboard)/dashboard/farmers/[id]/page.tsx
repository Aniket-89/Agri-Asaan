import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { z } from "zod";

import { CalendarPlusIcon, PhoneIcon, PlusIcon } from "@phosphor-icons/react/dist/ssr";

import { FieldMap } from "@/components/maps/field-map";
import { ScrollToHash } from "@/components/shared/scroll-to-hash";
import { StatusBanner } from "@/components/shared/status-banner";
import {
  Badge,
  Button,
  buttonClass,
  controlOnTintClass,
  Field,
  Page,
  PageHeader,
  PageSkeleton,
  Panel,
} from "@/components/ui";
import { format, withLocale, type Dictionary, type Locale } from "@/lib/i18n";
import { getDictionary } from "@/lib/i18n/dictionary";
import { listFarmerBookings } from "@/modules/bookings";
import { BookingList } from "@/modules/bookings/components/booking-ui";
import {
  canPlaceFarmers,
  canWorkOnFarmer,
  getFarmer,
  listPlacementVillages,
} from "@/modules/farmers";
import { canDrawBoundary, listCropOptions, listFarmerFields } from "@/modules/fields";
import { AddFieldForm } from "@/modules/fields/components/add-field-form";
import { indiaDate } from "@/modules/soil-tests";
import { SowingSection } from "@/modules/sowings/components/sowing-section";
import { getActiveMembershipContext, hasFeature } from "@/modules/organizations";

import { FieldCards } from "../../_fields/field-cards";
import { addFieldAction, placeFarmerAction } from "../actions";

export const instant = false;

const searchSchema = z.object({
  add: z.literal("1").optional().catch(undefined),
  status: z.enum(["saved", "placed"]).optional().catch(undefined),
  error: z.enum(["forbidden", "duplicate", "invalid", "not_found"]).optional().catch(undefined),
});

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.farmers.title };
}

// A regional admin (or organization admin) puts a farmer who registered by
// address into a village (ADR 0021). The database re-checks both scopes.
function PlaceFarmerForm({
  farmerId,
  villages,
  t,
}: {
  farmerId: string;
  villages: { id: string; name: string }[];
  t: Dictionary["farmers"];
}) {
  if (villages.length === 0) {
    return <p className="text-sm text-ink-muted">{t.waitingForPlacement}</p>;
  }
  return (
    <form action={placeFarmerAction} className="space-y-4">
      <input type="hidden" name="farmerId" value={farmerId} />
      <Field label={t.village} hint={t.placeHint}>
        <select name="villageId" required defaultValue="" className={controlOnTintClass}>
          <option value="" disabled>
            {t.chooseVillage}
          </option>
          {villages.map((village) => (
            <option key={village.id} value={village.id}>
              {village.name}
            </option>
          ))}
        </select>
      </Field>
      <Button variant="secondary" block>
        {t.placeSubmit}
      </Button>
    </form>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="py-3 first:pt-0 last:pb-0">
      <dt className="text-[13px] text-ink-muted">{label}</dt>
      <dd className="mt-0.5 text-sm font-semibold text-ink tabular-nums">{children}</dd>
    </div>
  );
}

// One farmer, for staff: their fields, their bookings and how to reach them.
async function FarmerDetailContent({
  params,
  searchParams,
  t,
  locale,
}: {
  params: PageProps<"/[lang]/dashboard/farmers/[id]">["params"];
  searchParams: PageProps<"/[lang]/dashboard/farmers/[id]">["searchParams"];
  t: Dictionary;
  locale: Locale;
}) {
  await connection();
  const context = await getActiveMembershipContext();
  if (!context) {
    redirect(withLocale(locale, "/login"));
  }

  const farmerId = z.uuid().safeParse((await params).id);
  if (!farmerId.success) {
    notFound();
  }

  const farmer = await getFarmer(context, farmerId.data);
  if (!farmer) {
    notFound();
  }

  const [
    fields,
    crops,
    search,
    bookings,
    placementVillages,
    canWork,
    cropMonitoring,
    spraying,
    scanning,
  ] = await Promise.all([
    listFarmerFields(context, farmer.id, locale),
    listCropOptions(context, locale),
    searchParams.then((value) => searchSchema.parse(value)),
    listFarmerBookings(context, farmer.id),
    listPlacementVillages(context, farmer),
    // Field and booking forms only for staff who may use them (ADR 0032).
    canWorkOnFarmer(context, farmer.id),
    hasFeature(context, "crop_monitoring"),
    hasFeature(context, "drone_spraying"),
    hasFeature(context, "drone_scan"),
  ]);
  const dateFormat = new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", {
    dateStyle: "medium",
  });
  const areaFormat = new Intl.NumberFormat(locale === "hi" ? "hi-IN" : "en-IN", {
    maximumFractionDigits: 2,
  });

  const adding = canWork && (search.add === "1" || fields.length === 0);
  const pageHref = withLocale(locale, `/dashboard/farmers/${farmer.id}`);
  const acres = (area: number) => format(t.fields.acres, { area: areaFormat.format(area) });
  const canBook = canWork && farmer.isActive && fields.length > 0 && (spraying || scanning);
  const totalAcres = fields.reduce((sum, field) => sum + field.areaAcres, 0);
  const address = [
    farmer.addressLine,
    farmer.locality,
    farmer.tehsilName,
    farmer.districtName,
    farmer.pincode,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <>
      <PageHeader
        large
        back={{ href: withLocale(locale, "/dashboard/farmers"), label: t.farmers.backToFarmers }}
        title={farmer.fullName}
        description={[farmer.villageName ?? farmer.locality, farmer.regionName]
          .filter(Boolean)
          .join(", ")}
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            {farmer.isActive ? null : <Badge tone="neutral">{t.farmers.inactive}</Badge>}
            {farmer.villageName ? null : (
              <Badge tone="neutral">
                {farmer.hasRegion ? t.farmers.notPlaced : t.farmers.outsideArea}
              </Badge>
            )}
            <a className={buttonClass({ variant: "secondary" })} href={`tel:+91${farmer.phone}`}>
              <PhoneIcon className="size-4" aria-hidden />
              <span className="tabular-nums">{farmer.phone}</span>
            </a>
            {canWork && !adding ? (
              <Link
                href={`${pageHref}?add=1#add-field`}
                className={buttonClass({ variant: "secondary" })}
              >
                <PlusIcon weight="bold" className="size-4" aria-hidden />
                {t.fields.add}
              </Link>
            ) : null}
            {canBook ? (
              <Link
                href={withLocale(locale, `/dashboard/bookings/new?farmer=${farmer.id}`)}
                className={buttonClass()}
              >
                <CalendarPlusIcon className="size-4" aria-hidden />
                {t.bookings.plan.newBooking}
              </Link>
            ) : null}
          </div>
        }
      />

      {search.error ? <StatusBanner kind="error" text={t.farmers.errors[search.error]} /> : null}
      {search.status === "saved" ? <StatusBanner kind="success" text={t.fields.saved} /> : null}
      {search.status === "placed" ? <StatusBanner kind="success" text={t.farmers.placed} /> : null}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <div className="space-y-5">
          {adding ? (
            <AddFieldForm
              action={addFieldAction}
              farmerId={farmer.id}
              crops={crops}
              center={farmer.villageLocation}
              cancelHref={fields.length > 0 ? `${pageHref}#fields` : undefined}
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

          <section id="fields" aria-labelledby="fields-heading" className="scroll-mt-20 space-y-4">
            <div className="flex items-baseline justify-between gap-3 px-1 tabular-nums">
              <h2 id="fields-heading" className="text-[15px] font-semibold text-ink">
                {t.fields.heading}
              </h2>
              {fields.length > 0 ? (
                <span className="text-[13px] text-ink-muted">{acres(totalAcres)}</span>
              ) : null}
            </div>
            {fields.length === 0 ? (
              <p className="px-1 text-ink-muted">{t.fields.none}</p>
            ) : (
              <>
                <div className="rounded-card bg-surface p-2 shadow-raised">
                  <FieldMap
                    label={format(t.maps.farmerFields, { name: farmer.fullName })}
                    labels={t.maps}
                    heightClass="h-64 lg:h-80"
                    pins={fields.map((field) => ({
                      id: field.id,
                      label: field.name,
                      detail: `${field.cropName}, ${acres(field.areaAcres)}`,
                      latitude: field.latitude,
                      longitude: field.longitude,
                      boundary: field.boundary,
                    }))}
                  />
                </div>
                <FieldCards
                  context={context}
                  fields={fields}
                  cropMonitoring={cropMonitoring}
                  canDraw={canWork && canDrawBoundary(context.role)}
                  locale={locale}
                  t={t}
                />
              </>
            )}
          </section>
        </div>

        <div className="space-y-5">
          {farmer.villageId || !canPlaceFarmers(context.role) ? null : (
            <Panel id="place" title={t.farmers.placeInVillage}>
              <PlaceFarmerForm farmerId={farmer.id} villages={placementVillages} t={t.farmers} />
            </Panel>
          )}
          <Panel id="farmer-bookings" title={t.bookings.farmerBookings}>
            {bookings.length > 0 ? (
              <BookingList bookings={bookings} locale={locale} t={t.bookings} flat />
            ) : (
              <p className="text-sm text-ink-muted">{t.farmers.noBookings}</p>
            )}
          </Panel>
          <Panel id="farmer-details" title={t.farmers.details}>
            <dl className="divide-y divide-line">
              <Detail label={t.farmers.phone}>{farmer.phone}</Detail>
              {farmer.villageName ? (
                <Detail label={t.farmers.village}>{farmer.villageName}</Detail>
              ) : null}
              {farmer.addressLine ? <Detail label={t.farmers.address}>{address}</Detail> : null}
              <Detail label={t.farmers.registeredLabel}>
                {dateFormat.format(new Date(farmer.createdAt))}
              </Detail>
            </dl>
          </Panel>
        </div>
      </div>
      <ScrollToHash />
    </>
  );
}

export default async function FarmerDetailPage({
  params,
  searchParams,
}: PageProps<"/[lang]/dashboard/farmers/[id]">) {
  const { locale, t } = await getDictionary();

  return (
    <Page width="wide">
      <Suspense fallback={<PageSkeleton />}>
        <FarmerDetailContent params={params} searchParams={searchParams} t={t} locale={locale} />
      </Suspense>
    </Page>
  );
}
