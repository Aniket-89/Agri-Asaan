import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database.types";

// Official places (Local Government Directory) shared by every organization:
// states, districts and their tehsils for all of India (ADR 0023). Public
// reference data, readable without signing in.

export type DistrictOption = { code: number; name: string; stateName: string };
export type TehsilOption = { code: number; name: string };
export type Places = { districts: DistrictOption[] };

// The API returns at most 1,000 rows per request. India has about 800
// districts, so they come in one request; a fuller list would be cut off,
// which is treated as an error rather than shown silently short.
const MAX_ROWS = 1000;

// Every district with its state, ordered by state then name. Sent with the
// page (a few tens of kilobytes); tehsils load per district (listTehsils).
export async function listPlaces(supabase: SupabaseClient<Database>): Promise<Places> {
  const { data, error } = await supabase
    .from("geo_districts")
    .select("code, name, state:geo_states!geo_districts_state_code_fkey(name)")
    .order("name");
  if (error || data.length >= MAX_ROWS) {
    throw new Error("Unable to load places.");
  }
  return {
    districts: data
      .map((row) => ({ code: row.code, name: row.name, stateName: row.state?.name ?? "" }))
      .sort((a, b) => a.stateName.localeCompare(b.stateName) || a.name.localeCompare(b.name)),
  };
}

// One district's tehsils, by name (no district has anywhere near 1,000).
export async function listTehsils(
  supabase: SupabaseClient<Database>,
  districtCode: number
): Promise<TehsilOption[]> {
  const { data, error } = await supabase
    .from("geo_subdistricts")
    .select("code, name")
    .eq("district_code", districtCode)
    .order("name");
  if (error) {
    throw new Error("Unable to load places.");
  }
  return data.map((row) => ({ code: row.code, name: row.name }));
}
