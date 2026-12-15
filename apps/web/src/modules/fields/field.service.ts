import type { SupabaseClient } from "@supabase/supabase-js";

import type { Locale } from "@/lib/i18n";
import { toPolygon, type GeoPolygon, type MapPin } from "@/lib/maps/geo";
import { toDomainError, type DomainErrorCode } from "@/lib/utils/db-errors";
import type { OrganizationRole } from "@/modules/organizations";
import { canWorkWithFarmers } from "@/modules/farmers";
import type { Database } from "@/types/database.types";
import { groupCrops, type CropGroup } from "./crop-groups";
import { DONE_STATUSES, fieldTone, OPEN_STATUSES } from "./field-map.rules";
import * as repository from "./field.repository";
import type { FieldInput } from "./field.schema";

export type FieldContext = {
  supabase: SupabaseClient<Database>;
  organizationId: string;
  role: OrganizationRole;
};

export type FieldItem = {
  id: string;
  name: string;
  cropName: string;
  areaAcres: number;
  latitude: number;
  longitude: number;
  boundary: GeoPolygon | null;
  isActive: boolean;
};

export type FieldResult = { ok: true } | { ok: false; error: DomainErrorCode };

// A new field, and what happened to the boundary drawn with it (if any).
export type AddFieldResult =
  | { ok: true; fieldId: string; boundaryError: DomainErrorCode | null }
  | { ok: false; error: DomainErrorCode };

const cropName = (crop: { name_en: string; name_hi: string }, locale: Locale) =>
  locale === "hi" ? crop.name_hi : crop.name_en;

export async function listCropOptions(context: FieldContext, locale: Locale): Promise<CropGroup[]> {
  const { data, error } = await repository.listActiveCrops(
    context.supabase,
    context.organizationId
  );
  if (error) {
    throw new Error("Unable to load crops.");
  }
  return groupCrops(
    data.map((crop) => ({ id: crop.id, name: cropName(crop, locale), category: crop.category }))
  );
}

type FieldRow = NonNullable<
  Awaited<ReturnType<typeof repository.listFieldsForFarmer>>["data"]
>[number];

function toFieldItem(field: FieldRow, locale: Locale): FieldItem {
  return {
    id: field.id,
    name: field.name,
    cropName: field.crop ? cropName(field.crop, locale) : "",
    areaAcres: field.area_acres,
    latitude: field.latitude,
    longitude: field.longitude,
    boundary: toPolygon(field.boundary_geojson),
    isActive: field.is_active,
  };
}

export async function listFarmerFields(
  context: FieldContext,
  farmerId: string,
  locale: Locale
): Promise<FieldItem[]> {
  const { data, error } = await repository.listFieldsForFarmer(
    context.supabase,
    context.organizationId,
    farmerId
  );
  if (error) {
    throw new Error("Unable to load fields.");
  }
  return data.map((field) => toFieldItem(field, locale));
}

// The active fields of several farmers at once, by farmer. RLS leaves out
// fields the caller may not read.
export async function listFieldsByFarmer(
  context: FieldContext,
  farmerIds: string[],
  locale: Locale
): Promise<Map<string, FieldItem[]>> {
  if (farmerIds.length === 0) {
    return new Map();
  }
  const { data, error } = await repository.listFieldsForFarmers(
    context.supabase,
    context.organizationId,
    farmerIds
  );
  if (error) {
    throw new Error("Unable to load fields.");
  }
  const byFarmer = new Map<string, FieldItem[]>();
  for (const field of data) {
    const fields = byFarmer.get(field.farmer_id) ?? [];
    fields.push(toFieldItem(field, locale));
    byFarmer.set(field.farmer_id, fields);
  }
  return byFarmer;
}

export type FieldSummary = {
  id: string;
  name: string;
  cropName: string;
  farmerName: string;
  boundary: GeoPolygon | null;
};

// Names and shapes of a few fields, keyed by id. RLS leaves out fields the
// caller may not read.
export async function listFieldSummaries(
  context: FieldContext,
  fieldIds: string[],
  locale: Locale
): Promise<Map<string, FieldSummary>> {
  if (fieldIds.length === 0) {
    return new Map();
  }
  const { data, error } = await repository.listFieldsByIds(
    context.supabase,
    context.organizationId,
    fieldIds
  );
  if (error) {
    throw new Error("Unable to load fields.");
  }
  return new Map(
    data.map((field) => [
      field.id,
      {
        id: field.id,
        name: field.name,
        cropName: field.crop ? cropName(field.crop, locale) : "",
        farmerName: field.farmer?.full_name ?? "",
        boundary: toPolygon(field.boundary_geojson),
      },
    ])
  );
}

// Staff add fields for farmers they manage; a farmer adds to their own record
// (ADR 0021). RLS enforces both. A boundary drawn with the field is saved
// right after through set_field_boundary, so the same database checks apply;
// if only that step fails, the field still exists and the caller says so.
export async function addField(
  context: FieldContext,
  input: FieldInput,
  boundary: GeoPolygon | null = null
): Promise<AddFieldResult> {
  if (!canWorkWithFarmers(context.role) && context.role !== "farmer") {
    return { ok: false, error: "forbidden" };
  }
  const { data, error } = await repository.insertField(
    context.supabase,
    context.organizationId,
    input
  );
  if (error) {
    return { ok: false, error: toDomainError(error) };
  }
  if (!boundary) {
    return { ok: true, fieldId: data.id, boundaryError: null };
  }
  const saved = await setFieldBoundary(context, data.id, boundary);
  return { ok: true, fieldId: data.id, boundaryError: saved.ok ? null : saved.error };
}

export type FieldDetail = FieldItem & { farmerId: string; cropId: string };

// One field the caller can read (RLS), or null.
export async function getField(
  context: FieldContext,
  fieldId: string,
  locale: Locale
): Promise<FieldDetail | null> {
  const { data, error } = await repository.getField(
    context.supabase,
    context.organizationId,
    fieldId
  );
  if (error) {
    throw new Error("Unable to load the field.");
  }
  if (!data) {
    return null;
  }
  return {
    id: data.id,
    farmerId: data.farmer_id,
    cropId: data.crop_id,
    name: data.name,
    cropName: data.crop ? cropName(data.crop, locale) : "",
    areaAcres: data.area_acres,
    latitude: data.latitude,
    longitude: data.longitude,
    boundary: toPolygon(data.boundary_geojson),
    isActive: data.is_active,
  };
}

// The farmer or staff who manage them draw a field's boundary (ADR 0025).
// The database checks the shape and RLS decides who may edit the field.
export function canDrawBoundary(role: OrganizationRole): boolean {
  return role === "farmer" || canWorkWithFarmers(role);
}

export async function setFieldBoundary(
  context: FieldContext,
  fieldId: string,
  boundary: GeoPolygon | null
): Promise<FieldResult> {
  if (!canDrawBoundary(context.role)) {
    return { ok: false, error: "forbidden" };
  }
  const { error } = await repository.setFieldBoundary(context.supabase, fieldId, boundary);
  return error ? { ok: false, error: toDomainError(error) } : { ok: true };
}

// Organization admins see every region; regional admins see theirs.
export function canViewFieldMap(role: OrganizationRole): boolean {
  return role === "organization_admin" || role === "regional_admin";
}

export type RegionOption = { id: string; name: string };

export async function listMapRegions(
  context: FieldContext & { userId: string }
): Promise<RegionOption[] | null> {
  if (!canViewFieldMap(context.role)) {
    return null;
  }
  const regions = await repository.listRegions(context.supabase, context.organizationId);
  if (regions.error) {
    throw new Error("Unable to load regions.");
  }
  if (context.role === "organization_admin") {
    return regions.data;
  }
  const own = await repository.listOwnRegionIds(
    context.supabase,
    context.organizationId,
    context.userId
  );
  if (own.error) {
    throw new Error("Unable to load regions.");
  }
  const ownIds = new Set(own.data.map((row) => row.region_id));
  return regions.data.filter((region) => ownIds.has(region.id));
}

export type RegionMapPin = MapPin & { farmerName: string; villageName: string; areaAcres: number };

const RECENT_DAYS = 30;

// Fields of a region as map pins, coloured by booking status: open booking,
// sprayed in the last 30 days, or neither.
export async function listRegionMapPins(
  context: FieldContext,
  regionId: string,
  today: string
): Promise<{ pins: RegionMapPin[]; truncated: boolean }> {
  const [year, month, day] = today.split("-").map(Number);
  const since = new Date(Date.UTC(year, month - 1, day - RECENT_DAYS)).toISOString().slice(0, 10);
  const [fields, lines] = await Promise.all([
    repository.listRegionFields(context.supabase, context.organizationId, regionId),
    repository.listRegionBookingLines(
      context.supabase,
      context.organizationId,
      regionId,
      [...OPEN_STATUSES, ...DONE_STATUSES],
      since
    ),
  ]);
  if (fields.error || lines.error) {
    throw new Error("Unable to load the field map.");
  }
  const statuses = new Map<string, string[]>();
  for (const line of lines.data) {
    if (line.booking) {
      statuses.set(line.field_id, [...(statuses.get(line.field_id) ?? []), line.booking.status]);
    }
  }
  return {
    pins: fields.data.map((field) => ({
      id: field.id,
      label: field.name,
      latitude: field.latitude,
      longitude: field.longitude,
      boundary: toPolygon(field.boundary_geojson),
      tone: fieldTone(statuses.get(field.id) ?? []),
      farmerName: field.farmer?.full_name ?? "",
      villageName: field.farmer?.village?.name ?? field.farmer?.locality ?? "",
      areaAcres: field.area_acres,
    })),
    truncated: fields.data.length >= repository.REGION_MAP_FIELD_LIMIT,
  };
}
