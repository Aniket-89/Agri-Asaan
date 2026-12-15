import type { PostgrestError } from "@supabase/supabase-js";

import type { Locale } from "@/lib/i18n";
import { toDomainError, type DomainErrorCode } from "@/lib/utils/db-errors";
import { formatSlotLabel } from "@/modules/bookings";
import type { ActiveMembershipContext } from "@/modules/organizations";
import type { DroneInput, DroneStatus, DroneStatusInput } from "./drone.schema";
import { canManageFleetItem, canViewFleet } from "./fleet.permissions";
import {
  summarizeFleetJobs,
  UPCOMING_JOB_STATUSES,
  type FleetJob,
  type FleetJobSummary,
} from "./fleet-jobs";
import * as repository from "./fleet.repository";

export type FleetRegion = { id: string; name: string };

export type DroneItem = {
  id: string;
  uid: string;
  model: string;
  status: DroneStatus;
  homeRegionName: string | null;
  canManage: boolean;
};

export type FleetScope = {
  regions: FleetRegion[];
  // Regions the caller may home new drones/pilots in.
  manageableRegions: FleetRegion[];
  canAddWithoutRegion: boolean;
  assignedRegionIds: ReadonlySet<string>;
};

export type FleetResult = { ok: true } | { ok: false; error: DomainErrorCode };

function unwrap<T>(result: { data: T | null; error: PostgrestError | null }, what: string): T {
  if (result.error || result.data === null) {
    throw new Error(`Unable to load ${what}.`);
  }
  return result.data;
}

export async function getFleetScope(context: ActiveMembershipContext): Promise<FleetScope | null> {
  if (!canViewFleet(context.role)) {
    return null;
  }
  const { supabase, organizationId, userId, role } = context;
  const [regions, own] = await Promise.all([
    repository.listRegions(supabase, organizationId).then((r) => unwrap(r, "regions")),
    role === "regional_admin"
      ? repository
          .listOwnRegionIds(supabase, organizationId, userId)
          .then((r) => unwrap(r, "regions"))
      : Promise.resolve([]),
  ]);
  const assignedRegionIds = new Set(own.map((row) => row.region_id));
  return {
    regions,
    manageableRegions: regions.filter((region) =>
      canManageFleetItem(role, region.id, assignedRegionIds)
    ),
    canAddWithoutRegion: canManageFleetItem(role, null, assignedRegionIds),
    assignedRegionIds,
  };
}

export async function listDrones(
  context: ActiveMembershipContext,
  scope: FleetScope
): Promise<DroneItem[]> {
  const rows = unwrap(
    await repository.listDrones(context.supabase, context.organizationId),
    "drones"
  );
  const regionName = new Map(scope.regions.map((region) => [region.id, region.name]));
  return rows.map((row) => ({
    id: row.id,
    uid: row.uid,
    model: row.model,
    status: row.status,
    homeRegionName: row.home_region_id ? (regionName.get(row.home_region_id) ?? null) : null,
    canManage: canManageFleetItem(context.role, row.home_region_id, scope.assignedRegionIds),
  }));
}

export async function addDrone(
  context: ActiveMembershipContext,
  input: DroneInput
): Promise<FleetResult> {
  if (!canViewFleet(context.role)) {
    return { ok: false, error: "forbidden" };
  }
  const { error } = await repository.insertDrone(context.supabase, context.organizationId, input);
  return error ? { ok: false, error: toDomainError(error) } : { ok: true };
}

export async function setDroneStatus(
  context: ActiveMembershipContext,
  input: DroneStatusInput
): Promise<FleetResult> {
  if (!canViewFleet(context.role)) {
    return { ok: false, error: "forbidden" };
  }
  const { error, count } = await repository.updateDroneStatus(
    context.supabase,
    context.organizationId,
    input
  );
  if (error) {
    return { ok: false, error: toDomainError(error) };
  }
  // RLS hides drones the caller may not change, so zero rows means "not yours".
  return count ? { ok: true } : { ok: false, error: "forbidden" };
}

type FleetJobRow = NonNullable<
  Awaited<ReturnType<typeof repository.listFleetJobs>>["data"]
>[number];

function toFleetJob({ pilot_user_id, drone_id, drone, booking }: FleetJobRow, locale: Locale) {
  return {
    bookingId: booking.id,
    status: booking.status,
    preferredDate: booking.preferred_date,
    slotLabel: booking.slot ? formatSlotLabel(booking.slot, locale) : null,
    farmerName: booking.farmer?.full_name ?? null,
    place: booking.village?.name ?? booking.farmer?.locality ?? null,
    plannedAcres: booking.total_acres,
    actualAcres: booking.actual_total_acres,
    pilotUserId: pilot_user_id,
    droneId: drone_id,
    droneUid: drone?.uid ?? null,
  } satisfies FleetJob;
}

// Jobs still to be flown, soonest first, by drone and by pilot.
export async function loadUpcomingFleetJobs(
  context: ActiveMembershipContext,
  locale: Locale
): Promise<{ byDrone: Map<string, FleetJob[]>; byPilot: Map<string, FleetJob[]> }> {
  const rows = unwrap(
    await repository.listUpcomingFleetJobs(
      context.supabase,
      context.organizationId,
      UPCOMING_JOB_STATUSES
    ),
    "jobs"
  );
  const jobs = rows
    .map((row) => toFleetJob(row, locale))
    .sort((a, b) => a.preferredDate.localeCompare(b.preferredDate));
  const byDrone = new Map<string, FleetJob[]>();
  const byPilot = new Map<string, FleetJob[]>();
  for (const job of jobs) {
    if (job.droneId) {
      byDrone.set(job.droneId, [...(byDrone.get(job.droneId) ?? []), job]);
    }
    byPilot.set(job.pilotUserId, [...(byPilot.get(job.pilotUserId) ?? []), job]);
  }
  return { byDrone, byPilot };
}

// The current jobs of one pilot or drone that the caller may see, plus the
// names of the pilots on them.
export async function loadFleetJobs(
  context: ActiveMembershipContext,
  filter: { pilotUserId: string } | { droneId: string },
  locale: Locale
): Promise<{ summary: FleetJobSummary; pilotNames: Map<string, string> }> {
  const rows = unwrap(
    await repository.listFleetJobs(context.supabase, context.organizationId, filter),
    "jobs"
  );
  const jobs = rows.map((row) => toFleetJob(row, locale));
  const pilotIds = [...new Set(jobs.map((job) => job.pilotUserId))];
  const people = pilotIds.length
    ? unwrap(await repository.listPeople(context.supabase, pilotIds), "pilot names")
    : [];
  return {
    summary: summarizeFleetJobs(jobs),
    pilotNames: new Map(people.map((person) => [person.id, person.full_name ?? ""])),
  };
}

export type DroneDetail = DroneItem & {
  jobs: FleetJobSummary;
  pilotNames: Map<string, string>;
};

export async function getDroneDetail(
  context: ActiveMembershipContext,
  scope: FleetScope,
  droneId: string,
  locale: Locale
): Promise<DroneDetail | null> {
  const { data, error } = await repository.getDrone(
    context.supabase,
    context.organizationId,
    droneId
  );
  if (error) {
    throw new Error("Unable to load drone.");
  }
  if (!data) {
    return null;
  }
  const { summary, pilotNames } = await loadFleetJobs(context, { droneId }, locale);
  const regionName = scope.regions.find((region) => region.id === data.home_region_id)?.name;
  return {
    id: data.id,
    uid: data.uid,
    model: data.model,
    status: data.status,
    homeRegionName: regionName ?? null,
    canManage: canManageFleetItem(context.role, data.home_region_id, scope.assignedRegionIds),
    jobs: summary,
    pilotNames,
  };
}
