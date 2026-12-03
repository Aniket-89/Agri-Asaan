import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database, TablesInsert } from "@/types/database.types";

type Client = SupabaseClient<Database>;

const COLUMNS =
  "id, crop_id, sown_on, variety, seed_treatment, basal_fertiliser, manure, other_inputs, created_at, crop:tenant_crops!field_sowings_crop_same_tenant(name_en, name_hi)";

// Newest first; on the same date the one recorded last. RLS limits rows to
// fields the caller can read.
export async function listForField(supabase: Client, tenantId: string, fieldId: string) {
  return supabase
    .from("field_sowings")
    .select(COLUMNS)
    .eq("tenant_id", tenantId)
    .eq("field_id", fieldId)
    .order("sown_on", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(100);
}

export async function insert(supabase: Client, row: TablesInsert<"field_sowings">) {
  return supabase.from("field_sowings").insert(row);
}

export async function remove(supabase: Client, tenantId: string, fieldId: string, id: string) {
  return supabase
    .from("field_sowings")
    .delete()
    .eq("tenant_id", tenantId)
    .eq("field_id", fieldId)
    .eq("id", id)
    .select("id");
}
