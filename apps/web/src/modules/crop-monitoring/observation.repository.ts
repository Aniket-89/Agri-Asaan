import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database.types";

type Client = SupabaseClient<Database>;

// Passes kept per field on screen: the MVP shows a narrow history.
export const PASSES_PER_FIELD = 8;
export const PIXEL_BUCKET = "field-rasters";
// The satellite worker's current processing (ADR 0026). Earlier versions
// read a catalogue whose values were mis-scaled, so they are not shown.
export const PROCESSING_VERSION = "s2c1-l2a-v3";

// Newest first. RLS limits rows to fields the caller can read. Readings from
// before boundaries were tracked (no boundary_at) are left out: their shape
// is unknown. The service drops readings of an earlier boundary.
export async function listObservations(supabase: Client, tenantId: string, fieldIds: string[]) {
  return supabase
    .from("field_observations")
    .select(
      "id, field_id, observed_at, source, processing_version, cloud_cover_pct, quality, ndvi_mean, ndre_mean, ndmi_mean, raster_path, boundary_at, field:fields!inner(boundary_updated_at)"
    )
    .eq("tenant_id", tenantId)
    .in("field_id", fieldIds)
    .eq("processing_version", PROCESSING_VERSION)
    .not("boundary_at", "is", null)
    .order("observed_at", { ascending: false })
    .limit(fieldIds.length * PASSES_PER_FIELD * 3);
}

export async function getScanStatus(supabase: Client, tenantId: string, fieldId: string) {
  return supabase
    .from("field_scan_status")
    .select("last_checked_at, last_error")
    .eq("tenant_id", tenantId)
    .eq("field_id", fieldId)
    .maybeSingle();
}

// With the caller's session: Storage RLS allows only files of fields the
// caller can read.
export async function downloadPixelFile(supabase: Client, path: string) {
  return supabase.storage.from(PIXEL_BUCKET).download(path);
}
