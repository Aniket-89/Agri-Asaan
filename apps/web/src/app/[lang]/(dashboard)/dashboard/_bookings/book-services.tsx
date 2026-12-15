import type { Dictionary, Locale } from "@/lib/i18n";
import {
  bookingDateWindow,
  firstOpenSlotDate,
  getSlotAvailability,
  listOpenBookedFieldIds,
  type BookingServiceType,
} from "@/modules/bookings";
import { BookingForm } from "@/modules/bookings/components/booking-ui";
import type { FieldItem } from "@/modules/fields";
import { hasFeature, type ActiveMembershipContext } from "@/modules/organizations";

import { createBookingAction } from "../bookings/actions";

// The booking forms for one farmer, one per service the organization offers.
// Used on the farmer's own Bookings page and on the staff page for a new
// booking.
export async function BookServices({
  context,
  farmerId,
  fields,
  slotDate,
  returnTo,
  locale,
  t,
}: {
  context: ActiveMembershipContext;
  farmerId: string;
  fields: FieldItem[];
  // The day picked in a form's date step, if any.
  slotDate?: string;
  returnTo: "my-bookings" | "new-booking";
  locale: Locale;
  t: Dictionary;
}) {
  const dateWindow = bookingDateWindow(new Date());
  const chosen =
    slotDate && slotDate >= dateWindow.min && slotDate <= dateWindow.max ? slotDate : null;
  const [spraying, scanning, bookedSpray, bookedScan, day] = await Promise.all([
    hasFeature(context, "drone_spraying"),
    hasFeature(context, "drone_scan"),
    listOpenBookedFieldIds(context, farmerId, "spray"),
    listOpenBookedFieldIds(context, farmerId, "drone_scan"),
    chosen
      ? getSlotAvailability(context, farmerId, chosen, locale).then((slots) => ({
          date: chosen,
          slots,
        }))
      : firstOpenSlotDate(context, farmerId, dateWindow, locale),
  ]);
  const offered: { serviceType: BookingServiceType; booked: Set<string> }[] = [
    ...(spraying ? [{ serviceType: "spray" as const, booked: bookedSpray }] : []),
    ...(scanning ? [{ serviceType: "drone_scan" as const, booked: bookedScan }] : []),
  ];

  return offered.map(({ serviceType, booked }) => (
    <BookingForm
      key={serviceType}
      farmerId={farmerId}
      fields={fields
        .filter((field) => field.isActive)
        .map((field) => ({
          id: field.id,
          name: field.name,
          cropName: field.cropName,
          areaAcres: field.areaAcres,
          boundaryPresent: field.boundary !== null,
          alreadyBooked: booked.has(field.id),
        }))}
      dateWindow={dateWindow}
      selectedDate={day.date}
      slots={day.slots}
      returnTo={returnTo}
      action={createBookingAction}
      locale={locale}
      t={t.bookings}
      serviceType={serviceType}
    />
  ));
}
