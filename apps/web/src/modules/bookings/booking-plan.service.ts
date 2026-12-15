import type { Locale } from "@/lib/i18n";
import { toPolygon, type GeoPolygon } from "@/lib/maps/geo";
import type { ActiveMembershipContext } from "@/modules/organizations";
import { CALLED_OFF_BOOKING_STATUSES, OPEN_BOOKING_STATUSES } from "./booking.rules";
import type { BookingStatus } from "./booking.rules";
import * as repository from "./booking.repository";
import type { BookingPlanFilter, BookingServiceType } from "./booking.schema";
import { bookingPlace, canUseBookingInbox, formatSlotLabel, unwrap } from "./booking.service";

// A booking with everything its card on the Bookings page shows.
export type PlanBooking = {
  id: string;
  status: BookingStatus;
  serviceType: BookingServiceType;
  preferredDate: string;
  totalAcres: number;
  notes: string | null;
  farmerName: string;
  phone: string;
  villageName: string;
  slot: { label: string; start: string } | null;
  fields: {
    id: string;
    name: string;
    cropName: string;
    latitude: number;
    longitude: number;
    boundary: GeoPolygon | null;
  }[];
  // Only filled for region managers, like on the booking itself.
  assignment: { pilotName: string; droneUid: string | null } | null;
  // Once the job is finished and has an amount.
  payment: { amount: number; paid: boolean } | null;
};

type PlanRow = NonNullable<Awaited<ReturnType<typeof repository.listPlanBookings>>["data"]>[number];

async function toPlanBookings(
  context: ActiveMembershipContext,
  rows: PlanRow[],
  locale: Locale
): Promise<PlanBooking[]> {
  const showAssignment = context.role !== "mitra";
  const pilotIds = showAssignment
    ? [...new Set(rows.flatMap((row) => row.assignment.map((item) => item.pilot_user_id)))]
    : [];
  const names = pilotIds.length
    ? unwrap(await repository.listProfileNames(context.supabase, pilotIds), "pilot names")
    : [];
  const nameOf = new Map(names.map((row) => [row.id, row.full_name]));

  return rows.map((row) => {
    const assignment = showAssignment ? row.assignment[0] : undefined;
    const finished = row.status === "completed" || row.status === "verified";
    return {
      id: row.id,
      status: row.status,
      serviceType: row.service_type,
      preferredDate: row.preferred_date,
      totalAcres: row.total_acres,
      notes: row.notes,
      farmerName: row.farmer?.full_name ?? "",
      phone: row.farmer?.phone ?? "",
      villageName: bookingPlace(row.village, row.farmer),
      slot: row.slot
        ? { label: formatSlotLabel(row.slot, locale), start: row.slot.start_time }
        : null,
      fields: row.lines.map((line) => ({
        id: line.field_id,
        name: line.field_name,
        cropName: locale === "hi" ? line.crop_name_hi : line.crop_name_en,
        latitude: line.latitude,
        longitude: line.longitude,
        boundary: toPolygon(line.field?.boundary_geojson),
      })),
      assignment: assignment
        ? {
            pilotName: nameOf.get(assignment.pilot_user_id) || "—",
            droneUid: assignment.drone?.uid ?? null,
          }
        : null,
      payment:
        finished && row.amount_due !== null
          ? { amount: row.amount_due, paid: row.paid_at !== null }
          : null,
    };
  });
}

type Narrowing = Pick<BookingPlanFilter, "region" | "pilot" | "service">;

// Only region managers see who flies, so only they can filter by it.
const narrowingFor = (context: ActiveMembershipContext, filter: Narrowing) => ({
  regionId: filter.region,
  serviceType: filter.service,
  pilotId: context.role === "mitra" ? undefined : filter.pilot,
});

// Every booking of a range of days that was not called off.
export async function listPlannedBookings(
  context: ActiveMembershipContext,
  range: { from: string; to: string },
  filter: Narrowing,
  locale: Locale
): Promise<PlanBooking[] | null> {
  if (!canUseBookingInbox(context.role)) {
    return null;
  }
  const rows = unwrap(
    await repository.listPlanBookings(context.supabase, context.organizationId, {
      ...narrowingFor(context, filter),
      from: range.from,
      to: range.to,
      notStatuses: CALLED_OFF_BOOKING_STATUSES,
    }),
    "planned bookings"
  );
  return toPlanBookings(context, rows, locale);
}

// Bookings of any day, found by farmer or village, or by where they stand.
export async function findBookings(
  context: ActiveMembershipContext,
  filter: BookingPlanFilter,
  today: string,
  locale: Locale
): Promise<{ bookings: PlanBooking[]; limited: boolean } | null> {
  if (!canUseBookingInbox(context.role)) {
    return null;
  }
  const { supabase, organizationId } = context;
  let people: repository.PlanQuery["people"];
  if (filter.q) {
    const [farmers, villages] = await Promise.all([
      repository.findFarmerIds(supabase, organizationId, filter.q),
      repository.findVillageIds(supabase, organizationId, filter.q),
    ]);
    people = {
      farmerIds: unwrap(farmers, "farmers").map((row) => row.id),
      villageIds: unwrap(villages, "villages").map((row) => row.id),
    };
    if (people.farmerIds.length + people.villageIds.length === 0) {
      return { bookings: [], limited: false };
    }
  }
  const { status } = filter;
  const open =
    status === "late" || (!!status && status !== "all" && OPEN_BOOKING_STATUSES.includes(status));
  const rows = unwrap(
    await repository.listPlanBookings(supabase, organizationId, {
      ...narrowingFor(context, filter),
      people,
      statuses:
        status === "late"
          ? OPEN_BOOKING_STATUSES
          : status && status !== "all"
            ? [status]
            : undefined,
      before: status === "late" ? today : undefined,
      // Open work soonest first, everything else newest first.
      newestFirst: !open,
    }),
    "bookings"
  );
  return {
    bookings: await toPlanBookings(context, rows, locale),
    limited: rows.length === repository.BOOKING_LIST_LIMIT,
  };
}
