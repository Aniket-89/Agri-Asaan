import type { SupabaseClient } from "@supabase/supabase-js";

import type { BookingStatus } from "@/modules/bookings";
import type { Database } from "@/types/database.types";
import type { DroneInput, DroneStatusInput } from "./drone.schema";

type Client = SupabaseClient<Database>;

// Queries shared by the drones and pilots modules. All run with the caller's
// session, so RLS scopes every result.

export async function listRegions(supabase: Client, tenantId: string) {
  return supabase.from("regions").select("id, name").eq("tenant_id", tenantId).order("name");
}

export async function listOwnRegionIds(supabase: Client, tenantId: string, userId: string) {
  return supabase
    .from("regional_admin_regions")
    .select("region_id")
    .eq("tenant_id", tenantId)
    .eq("user_id", userId);
}

export async function listDrones(supabase: Client, tenantId: string) {
  return supabase
    .from("drones")
    .select("id, uid, model, status, home_region_id")
    .eq("tenant_id", tenantId)
    .order("uid");
}

export async function insertDrone(supabase: Client, tenantId: string, input: DroneInput) {
  return supabase.from("drones").insert({
    tenant_id: tenantId,
    uid: input.uid,
    model: input.model,
    home_region_id: input.homeRegionId ?? null,
  });
}

export async function updateDroneStatus(
  supabase: Client,
  tenantId: string,
  input: DroneStatusInput
) {
  return supabase
    .from("drones")
    .update({ status: input.status, updated_at: new Date().toISOString() }, { count: "exact" })
    .eq("tenant_id", tenantId)
    .eq("id", input.droneId);
}

export async function getDrone(supabase: Client, tenantId: string, droneId: string) {
  return supabase
    .from("drones")
    .select("id, uid, model, status, home_region_id")
    .eq("tenant_id", tenantId)
    .eq("id", droneId)
    .maybeSingle();
}

const FLEET_JOB_LIMIT = 200;

// Current assignments of one pilot or one drone, with the booking. RLS on
// booking_assignments and bookings limits rows to bookings the caller may see.
const FLEET_JOB_COLUMNS =
  "pilot_user_id, drone_id, drone:drones!booking_assignments_drone_same_tenant(uid), booking:bookings!booking_assignments_booking_same_tenant!inner(id, status, preferred_date, total_acres, actual_total_acres, farmer:farmers!bookings_farmer_same_tenant(full_name, locality), village:villages!bookings_village_same_tenant(name), slot:spray_slots!bookings_slot_same_tenant(name_en, name_hi, start_time, end_time))";

export async function listFleetJobs(
  supabase: Client,
  tenantId: string,
  filter: { pilotUserId: string } | { droneId: string }
) {
  const request = supabase
    .from("booking_assignments")
    .select(FLEET_JOB_COLUMNS)
    .eq("tenant_id", tenantId)
    .eq("is_current", true)
    .order("assigned_at", { ascending: false })
    .limit(FLEET_JOB_LIMIT);
  return "pilotUserId" in filter
    ? request.eq("pilot_user_id", filter.pilotUserId)
    : request.eq("drone_id", filter.droneId);
}

// Every current assignment whose booking is still to be flown, for the
// cards on the fleet page. RLS limits them to the caller's area.
export async function listUpcomingFleetJobs(
  supabase: Client,
  tenantId: string,
  statuses: readonly BookingStatus[]
) {
  return supabase
    .from("booking_assignments")
    .select(FLEET_JOB_COLUMNS)
    .eq("tenant_id", tenantId)
    .eq("is_current", true)
    .in("booking.status", [...statuses])
    .limit(FLEET_JOB_LIMIT);
}

export async function listPeople(supabase: Client, profileIds: string[]) {
  return supabase.from("profiles").select("id, full_name").in("id", profileIds);
}
