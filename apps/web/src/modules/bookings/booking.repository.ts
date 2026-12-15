import type { SupabaseClient } from "@supabase/supabase-js";

import { escapeLikePattern } from "@/lib/utils/db-errors";
import type { Database } from "@/types/database.types";
import { OPEN_BOOKING_STATUSES, type BookingStatus } from "./booking.rules";
import type {
  AssignBookingInput,
  BookingStatusChangeInput,
  CompleteJobInput,
  CreateBookingInput,
  StartJobInput,
} from "./booking.schema";

type Client = SupabaseClient<Database>;

export const BOOKING_LIST_LIMIT = 100;

// Reads run with the caller's session (RLS scopes them); writes go through
// the create_booking / set_booking_status database functions only.

export async function callCreateBooking(supabase: Client, input: CreateBookingInput) {
  return supabase.rpc("create_booking", {
    p_booking_id: input.id,
    p_farmer_id: input.farmerId,
    p_field_ids: input.fieldIds,
    p_preferred_date: input.preferredDate,
    p_slot_id: input.slotId,
    p_service_type: input.serviceType,
    p_notes: input.notes,
  });
}

export async function callSetBookingStatus(supabase: Client, input: BookingStatusChangeInput) {
  return supabase.rpc("set_booking_status", {
    p_booking_id: input.bookingId,
    p_to_status: input.toStatus,
    p_reason: input.reason,
  });
}

const LIST_COLUMNS =
  "id, status, service_type, preferred_date, total_acres, created_at, farmer:farmers!bookings_farmer_same_tenant(full_name, locality, pincode), village:villages!bookings_village_same_tenant(name)";

// What a booking's card on the Bookings page shows.
const PLAN_COLUMNS =
  "id, status, service_type, preferred_date, total_acres, notes, amount_due, paid_at, farmer:farmers!bookings_farmer_same_tenant(full_name, phone, locality, pincode), village:villages!bookings_village_same_tenant(name), slot:spray_slots!bookings_slot_same_tenant(name_en, name_hi, start_time, end_time), lines:booking_fields!booking_fields_booking_same_farmer(field_id, field_name, crop_name_en, crop_name_hi, latitude, longitude, field:fields!booking_fields_field_same_farmer(boundary_geojson)), assignment:booking_assignments!booking_assignments_booking_same_tenant(pilot_user_id, drone:drones!booking_assignments_drone_same_tenant(uid))";

// Joined only to drop bookings that a given pilot does not fly.
const PILOT_MATCH =
  ", pilot_match:booking_assignments!booking_assignments_booking_same_tenant!inner(booking_id)";

export type PlanQuery = {
  from?: string;
  to?: string;
  // Booked for a day before this one.
  before?: string;
  statuses?: readonly BookingStatus[];
  notStatuses?: readonly BookingStatus[];
  regionId?: string;
  pilotId?: string;
  serviceType?: "spray" | "drone_scan";
  // Of any of these farmers, or in any of these villages.
  people?: { farmerIds: string[]; villageIds: string[] };
  newestFirst?: boolean;
};

export async function listPlanBookings(supabase: Client, tenantId: string, query: PlanQuery) {
  let request = supabase
    .from("bookings")
    // The extra join changes which rows come back, not their columns.
    .select((query.pilotId ? PLAN_COLUMNS + PILOT_MATCH : PLAN_COLUMNS) as typeof PLAN_COLUMNS)
    .eq("tenant_id", tenantId)
    .eq("assignment.is_current", true)
    .order("preferred_date", { ascending: !query.newestFirst })
    .order("created_at")
    .order("field_name", { referencedTable: "lines" })
    .limit(BOOKING_LIST_LIMIT);
  if (query.from) request = request.gte("preferred_date", query.from);
  if (query.to) request = request.lte("preferred_date", query.to);
  if (query.before) request = request.lt("preferred_date", query.before);
  if (query.statuses) request = request.in("status", [...query.statuses]);
  if (query.notStatuses) request = request.not("status", "in", `(${query.notStatuses.join(",")})`);
  if (query.regionId) request = request.eq("region_id", query.regionId);
  if (query.serviceType) request = request.eq("service_type", query.serviceType);
  if (query.pilotId) {
    request = request
      .eq("pilot_match.pilot_user_id", query.pilotId)
      .eq("pilot_match.is_current", true);
  }
  if (query.people) {
    const { farmerIds, villageIds } = query.people;
    request = request.or(
      [
        farmerIds.length > 0 ? `farmer_id.in.(${farmerIds.join(",")})` : null,
        villageIds.length > 0 ? `village_id.in.(${villageIds.join(",")})` : null,
      ]
        .filter(Boolean)
        .join(",")
    );
  }
  return request;
}

// How many farmers or villages one search may match.
const SEARCH_MATCH_LIMIT = 50;

export async function findFarmerIds(supabase: Client, tenantId: string, name: string) {
  return supabase
    .from("farmers")
    .select("id")
    .eq("tenant_id", tenantId)
    .ilike("full_name", `%${escapeLikePattern(name)}%`)
    .limit(SEARCH_MATCH_LIMIT);
}

export async function findVillageIds(supabase: Client, tenantId: string, name: string) {
  return supabase
    .from("villages")
    .select("id")
    .eq("tenant_id", tenantId)
    .ilike("name", `%${escapeLikePattern(name)}%`)
    .limit(SEARCH_MATCH_LIMIT);
}

// Bookings in any of the given statuses. Home uses this so that old closed
// bookings do not use up the row limit.
export async function listBookingsInStatuses(
  supabase: Client,
  tenantId: string,
  statuses: readonly BookingStatus[]
) {
  return supabase
    .from("bookings")
    .select(LIST_COLUMNS)
    .eq("tenant_id", tenantId)
    .in("status", [...statuses])
    .order("preferred_date")
    .order("created_at")
    .limit(BOOKING_LIST_LIMIT);
}

// The open bookings of several farmers, earliest day first.
export async function listOpenBookingsOf(
  supabase: Client,
  tenantId: string,
  farmerIds: string[],
  statuses: readonly BookingStatus[]
) {
  return supabase
    .from("bookings")
    .select("farmer_id, status, preferred_date")
    .eq("tenant_id", tenantId)
    .in("farmer_id", farmerIds)
    .in("status", [...statuses])
    .order("preferred_date")
    .order("created_at");
}

// Agreed sprays booked for a range of days, both ends included.
export async function listSpraysBetween(
  supabase: Client,
  tenantId: string,
  from: string,
  to: string,
  statuses: readonly BookingStatus[]
) {
  return supabase
    .from("bookings")
    .select(LIST_COLUMNS)
    .eq("tenant_id", tenantId)
    .eq("service_type", "spray")
    .in("status", [...statuses])
    .gte("preferred_date", from)
    .lte("preferred_date", to)
    .order("preferred_date")
    .limit(BOOKING_LIST_LIMIT);
}

export async function listFarmerBookings(supabase: Client, tenantId: string, farmerId: string) {
  return supabase
    .from("bookings")
    .select(LIST_COLUMNS)
    .eq("tenant_id", tenantId)
    .eq("farmer_id", farmerId)
    .order("created_at", { ascending: false })
    .limit(BOOKING_LIST_LIMIT);
}

export async function listOpenBookedFieldIds(
  supabase: Client,
  tenantId: string,
  farmerId: string,
  serviceType: "spray" | "drone_scan"
) {
  return supabase
    .from("booking_fields")
    .select(
      "field_id, booking:bookings!booking_fields_booking_same_farmer!inner(status, service_type)"
    )
    .eq("tenant_id", tenantId)
    .eq("farmer_id", farmerId)
    .eq("booking.service_type", serviceType)
    .in("booking.status", [...OPEN_BOOKING_STATUSES]);
}

export async function getBooking(supabase: Client, tenantId: string, bookingId: string) {
  return supabase
    .from("bookings")
    .select(
      "id, status, service_type, preferred_date, notes, total_acres, region_id, requested_by, created_at, started_at, completed_at, actual_total_acres, completion_notes, verified_at, farmer:farmers!bookings_farmer_same_tenant(id, full_name, phone, profile_id, locality, pincode), village:villages!bookings_village_same_tenant(name), slot:spray_slots!bookings_slot_same_tenant(name_en, name_hi, start_time, end_time)"
    )
    .eq("tenant_id", tenantId)
    .eq("id", bookingId)
    .maybeSingle();
}

export async function listBookingLines(supabase: Client, bookingId: string) {
  return supabase
    .from("booking_fields")
    .select(
      "field_id, field_name, crop_name_en, crop_name_hi, area_acres, actual_acres, latitude, longitude"
    )
    .eq("booking_id", bookingId)
    .order("field_name");
}

export async function listBookingHistory(supabase: Client, bookingId: string) {
  return supabase
    .from("booking_status_history")
    .select("id, from_status, to_status, reason, actor_id, created_at")
    .eq("booking_id", bookingId)
    .order("id");
}

export async function listProfileNames(supabase: Client, ids: string[]) {
  return supabase.from("profiles").select("id, full_name").in("id", ids);
}

export async function listOwnRegionIds(supabase: Client, tenantId: string, userId: string) {
  return supabase
    .from("regional_admin_regions")
    .select("region_id")
    .eq("tenant_id", tenantId)
    .eq("user_id", userId);
}

export async function getOwnFarmerRecord(supabase: Client, tenantId: string, userId: string) {
  return supabase
    .from("farmers")
    .select("id, village_id, region_id")
    .eq("tenant_id", tenantId)
    .eq("profile_id", userId)
    .maybeSingle();
}

export async function listSlotAvailability(supabase: Client, farmerId: string, date: string) {
  return supabase.rpc("list_slot_availability", { p_farmer_id: farmerId, p_date: date });
}

export async function callAssignBooking(supabase: Client, input: AssignBookingInput) {
  return supabase.rpc("assign_booking", {
    p_booking_id: input.bookingId,
    p_pilot_user_id: input.pilotUserId,
    p_drone_id: input.droneId,
  });
}

export async function listAssignmentOptions(supabase: Client, bookingId: string) {
  return supabase.rpc("list_assignment_options", { p_booking_id: bookingId });
}

export async function getCurrentAssignment(supabase: Client, bookingId: string) {
  return supabase
    .from("booking_assignments")
    .select("pilot_user_id, drone:drones!booking_assignments_drone_same_tenant(uid, model)")
    .eq("booking_id", bookingId)
    .eq("is_current", true)
    .maybeSingle();
}

export async function listMyJobs(supabase: Client, tenantId: string) {
  return supabase.rpc("list_my_jobs", { p_tenant_id: tenantId });
}

export async function callStartJob(supabase: Client, input: StartJobInput) {
  return supabase.rpc("start_job", { p_booking_id: input.bookingId });
}

export async function callCompleteJob(supabase: Client, input: CompleteJobInput) {
  return supabase.rpc("complete_job", {
    p_booking_id: input.bookingId,
    p_field_ids: input.fieldIds,
    p_acres: input.acres,
    p_notes: input.notes,
  });
}
