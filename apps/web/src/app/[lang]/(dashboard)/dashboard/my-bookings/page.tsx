import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { z } from "zod";

import { ClipboardTextIcon, UserCircleIcon } from "@phosphor-icons/react/dist/ssr";

import { ScrollToHash } from "@/components/shared/scroll-to-hash";
import { StatusBanner } from "@/components/shared/status-banner";
import { EmptyState, Page, PageHeader, PageSkeleton } from "@/components/ui";
import { withLocale, type Dictionary, type Locale } from "@/lib/i18n";
import { getDictionary } from "@/lib/i18n/dictionary";
import {
  BOOKING_ERROR_CODES,
  bookingDateWindow,
  getOwnFarmer,
  firstOpenSlotDate,
  getSlotAvailability,
  listFarmerBookings,
  listOpenBookedFieldIds,
} from "@/modules/bookings";
import { BookingForm, BookingList } from "@/modules/bookings/components/booking-ui";
import { listFarmerFields } from "@/modules/fields";
import { getActiveMembershipContext, hasFeature } from "@/modules/organizations";

import { createBookingAction } from "../bookings/actions";

export const instant = false;

const searchSchema = z.object({
  bookingError: z.enum(BOOKING_ERROR_CODES).optional().catch(undefined),
  slotDate: z.iso.date().optional().catch(undefined),
});

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.bookings.myBookingsTitle };
}

// The farmer's Bookings tab: book spraying for their fields, then follow
// their requests. Moved here from the old "My farm" page (ADR 0031).
async function MyBookingsContent({
  searchParams,
  t,
  locale,
}: {
  searchParams: PageProps<"/[lang]/dashboard/my-bookings">["searchParams"];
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
  const [
    fields,
    bookings,
    sprayBookedFieldIds,
    scanBookedFieldIds,
    droneSpraying,
    droneScan,
    search,
  ] = await Promise.all([
    listFarmerFields(context, farmerId, locale),
    listFarmerBookings(context, farmerId),
    listOpenBookedFieldIds(context, farmerId, "spray"),
    listOpenBookedFieldIds(context, farmerId, "drone_scan"),
    hasFeature(context, "drone_spraying"),
    hasFeature(context, "drone_scan"),
    searchParams.then((value) => searchSchema.parse(value)),
  ]);
  const dateWindow = bookingDateWindow(new Date());
  const chosenDate =
    search.slotDate && search.slotDate >= dateWindow.min && search.slotDate <= dateWindow.max
      ? search.slotDate
      : null;
  const { date: selectedDate, slots } = chosenDate
    ? {
        date: chosenDate,
        slots: await getSlotAvailability(context, farmerId, chosenDate, locale),
      }
    : await firstOpenSlotDate(context, farmerId, dateWindow, locale);

  return (
    <>
      {search.bookingError ? (
        <StatusBanner kind="error" text={t.bookings.errors[search.bookingError]} />
      ) : null}
      {ownFarmer.inServiceArea ? null : (
        <p className="rounded-control bg-sun-soft px-4 py-3 text-sun-ink">
          {t.bookings.outsideServiceArea}
        </p>
      )}

      {droneSpraying ? (
        <BookingForm
          farmerId={farmerId}
          fields={fields
            .filter((field) => field.isActive)
            .map((field) => ({
              id: field.id,
              name: field.name,
              cropName: field.cropName,
              areaAcres: field.areaAcres,
              boundaryPresent: field.boundary !== null,
              alreadyBooked: sprayBookedFieldIds.has(field.id),
            }))}
          dateWindow={dateWindow}
          selectedDate={selectedDate}
          slots={slots}
          returnTo="my-bookings"
          action={createBookingAction}
          locale={locale}
          t={t.bookings}
          serviceType="spray"
        />
      ) : null}

      {droneScan ? (
        <BookingForm
          farmerId={farmerId}
          fields={fields
            .filter((field) => field.isActive)
            .map((field) => ({
              id: field.id,
              name: field.name,
              cropName: field.cropName,
              areaAcres: field.areaAcres,
              boundaryPresent: field.boundary !== null,
              alreadyBooked: scanBookedFieldIds.has(field.id),
            }))}
          dateWindow={dateWindow}
          selectedDate={selectedDate}
          slots={slots}
          returnTo="my-bookings"
          action={createBookingAction}
          locale={locale}
          t={t.bookings}
          serviceType="drone_scan"
        />
      ) : null}

      {bookings.length > 0 ? (
        <section className="space-y-3" aria-labelledby="my-bookings-heading">
          <h2
            id="my-bookings-heading"
            className="flex items-center gap-2 text-lg font-semibold text-ink"
          >
            <ClipboardTextIcon className="size-5 text-leaf" aria-hidden />
            {t.bookings.farmerBookings}
          </h2>
          <BookingList bookings={bookings} locale={locale} t={t.bookings} showFarmer={false} />
        </section>
      ) : null}
      <ScrollToHash />
    </>
  );
}

export default async function MyBookingsPage({
  searchParams,
}: PageProps<"/[lang]/dashboard/my-bookings">) {
  const { locale, t } = await getDictionary();

  return (
    <Page>
      <PageHeader title={t.bookings.myBookingsTitle} />
      <Suspense fallback={<PageSkeleton />}>
        <MyBookingsContent searchParams={searchParams} t={t} locale={locale} />
      </Suspense>
    </Page>
  );
}
