import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database.types";

type Client = SupabaseClient<Database>;

// Passes kept per field on screen: the MVP shows a narrow history.
export const PASSES_PER_FIELD = 8;
export const PIXEL_BUCKET = "field-rasters";
// The satellite worker's processing versions shown, newest first (ADR 0026,
// ADR 0038). v4 adds six indices; a pass stored in both is shown from v4.
// Versions before v3 read a catalogue whose values were mis-scaled, so they
// are not shown.
export const PROCESSING_VERSIONS = ["s2c1-l2a-v4", "s2c1-l2a-v3"] as const;

// Newest first. RLS limits rows to fields the caller can read. Readings from
// before boundaries were tracked (no boundary_at) are left out: their shape
// is unknown. The service drops readings of an earlier boundary.
export async function listObservations(supabase: Client, tenantId: string, fieldIds: string[]) {
  return (
    supabase
      .from("field_observations")
      .select(
        "id, field_id, observed_at, source, processing_version, cloud_cover_pct, quality, ndvi_mean, ndre_mean, ndmi_mean, evi2_mean, msavi2_mean, gndvi_mean, cire_mean, ndwi_mean, nbr_mean, raster_path, boundary_at, field:fields!inner(boundary_updated_at)"
      )
      .eq("tenant_id", tenantId)
      .in("field_id", fieldIds)
      .in("processing_version", [...PROCESSING_VERSIONS])
      .not("boundary_at", "is", null)
      .order("observed_at", { ascending: false })
      // Room for cloudy passes, and for passes stored under both versions.
      .limit(fieldIds.length * PASSES_PER_FIELD * 6)
  );
}

// PostgREST's row cap. Newest first, so past it only the older passes of a
// very large organization go missing.
const RECENT_LIMIT = 1000;

// Usable vigour readings of every active field the caller can read (RLS)
// since a time, newest first.
export async function listRecentVigour(supabase: Client, tenantId: string, since: string) {
  return supabase
    .from("field_observations")
    .select(
      "field_id, observed_at, source, processing_version, quality, ndvi_mean, raster_path, boundary_at, field:fields!inner(boundary_updated_at, is_active)"
    )
    .eq("tenant_id", tenantId)
    .eq("field.is_active", true)
    .in("processing_version", [...PROCESSING_VERSIONS])
    .neq("quality", "cloudy")
    .not("ndvi_mean", "is", null)
    .not("boundary_at", "is", null)
    .gte("observed_at", since)
    .order("observed_at", { ascending: false })
    .limit(RECENT_LIMIT);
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
