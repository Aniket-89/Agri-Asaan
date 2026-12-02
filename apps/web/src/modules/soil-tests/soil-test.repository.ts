import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database, TablesInsert, TablesUpdate } from "@/types/database.types";

import { REPORT_BUCKET } from "./soil-test.schema";

type Client = SupabaseClient<Database>;

const COLUMNS =
  "id, field_id, tested_on, lab_name, sample_id, ph, ec_ds_m, organic_carbon_pct, nitrogen_kg_ha, phosphorus_kg_ha, potassium_kg_ha, sulphur_ppm, zinc_ppm, iron_ppm, copper_ppm, manganese_ppm, boron_ppm, report_path, created_at";

// Newest first. RLS limits rows to fields the caller can read.
export async function listForField(supabase: Client, tenantId: string, fieldId: string) {
  return supabase
    .from("field_soil_tests")
    .select(COLUMNS)
    .eq("tenant_id", tenantId)
    .eq("field_id", fieldId)
    .order("tested_on", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(100);
}

export async function getOne(supabase: Client, tenantId: string, fieldId: string, id: string) {
  return supabase
    .from("field_soil_tests")
    .select(COLUMNS)
    .eq("tenant_id", tenantId)
    .eq("field_id", fieldId)
    .eq("id", id)
    .maybeSingle();
}

export async function insert(supabase: Client, row: TablesInsert<"field_soil_tests">) {
  return supabase.from("field_soil_tests").insert(row);
}

export async function update(
  supabase: Client,
  tenantId: string,
  fieldId: string,
  id: string,
  changes: TablesUpdate<"field_soil_tests">
) {
  return supabase
    .from("field_soil_tests")
    .update(changes)
    .eq("tenant_id", tenantId)
    .eq("field_id", fieldId)
    .eq("id", id)
    .select("id");
}

export async function remove(supabase: Client, tenantId: string, fieldId: string, id: string) {
  return supabase
    .from("field_soil_tests")
    .delete()
    .eq("tenant_id", tenantId)
    .eq("field_id", fieldId)
    .eq("id", id)
    .select("id");
}

// With the caller's session: Storage RLS decides.
export async function removeReportFile(supabase: Client, path: string) {
  return supabase.storage.from(REPORT_BUCKET).remove([path]);
}

export async function signReportUrl(supabase: Client, path: string, seconds: number) {
  return supabase.storage.from(REPORT_BUCKET).createSignedUrl(path, seconds);
}
