import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { z } from "zod";

import { UserCircleIcon } from "@phosphor-icons/react/dist/ssr";

import { ScrollToHash } from "@/components/shared/scroll-to-hash";
import { StatusBanner } from "@/components/shared/status-banner";
import { EmptyState, Page, PageHeader, PageSkeleton, Panel } from "@/components/ui";
import { withLocale, type Dictionary, type Locale } from "@/lib/i18n";
import { getDictionary } from "@/lib/i18n/dictionary";
import { BOOKING_ERROR_CODES, getOwnFarmer, listFarmerBookings } from "@/modules/bookings";
import { BookingList } from "@/modules/bookings/components/booking-ui";
import { listFarmerFields } from "@/modules/fields";
import { getActiveMembershipContext } from "@/modules/organizations";

import { BookServices } from "../_bookings/book-services";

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
  const [fields, bookings, search] = await Promise.all([
    listFarmerFields(context, farmerId, locale),
    listFarmerBookings(context, farmerId),
    searchParams.then((value) => searchSchema.parse(value)),
  ]);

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

      <div
        className={`grid grid-cols-[minmax(0,1fr)] gap-5 lg:items-start ${
          bookings.length > 0 ? "lg:grid-cols-[minmax(0,1fr)_420px]" : ""
        }`}
      >
        <div className="max-w-4xl space-y-5">
          <BookServices
            context={context}
            farmerId={farmerId}
            fields={fields}
            slotDate={search.slotDate}
            returnTo="my-bookings"
            locale={locale}
            t={t}
          />
        </div>
        {bookings.length > 0 ? (
          <Panel id="my-bookings" title={t.bookings.farmerBookings}>
            <BookingList bookings={bookings} locale={locale} t={t.bookings} flat />
          </Panel>
        ) : null}
      </div>
      <ScrollToHash />
    </>
  );
}

export default async function MyBookingsPage({
  searchParams,
}: PageProps<"/[lang]/dashboard/my-bookings">) {
  const { locale, t } = await getDictionary();

  return (
    <Page width="wide">
      <PageHeader large title={t.bookings.myBookingsTitle} />
      <Suspense fallback={<PageSkeleton />}>
        <MyBookingsContent searchParams={searchParams} t={t} locale={locale} />
      </Suspense>
    </Page>
  );
}
