import type { SupabaseClient } from "@supabase/supabase-js";

import type { Locale } from "@/lib/i18n";
import { toDomainError, type DomainErrorCode } from "@/lib/utils/db-errors";
import { canWorkWithFarmers } from "@/modules/farmers";
import type { OrganizationRole } from "@/modules/organizations";
import type { Database } from "@/types/database.types";

import { seasonOf, type SeasonLabel } from "./season";
import {
  SOWING_INPUT_COLUMNS,
  SOWING_INPUTS,
  type SowingInput,
  type SowingInputKind,
} from "./sowing.schema";
import * as repository from "./sowing.repository";

export type SowingContext = {
  supabase: SupabaseClient<Database>;
  organizationId: string;
  role: OrganizationRole;
};

export type Sowing = {
  id: string;
  cropName: string;
  sownOn: string;
  season: SeasonLabel;
  variety: string | null;
  // Only the inputs that were recorded.
  inputs: Partial<Record<SowingInputKind, string>>;
};

export type SowingResult = { ok: true } | { ok: false; error: DomainErrorCode };

// Who sees the record/delete controls: the farmer, and staff who manage
// farmers. The database decides for each field (ADR 0033); this only hides
// buttons that would be refused.
export function canEditSowings(role: OrganizationRole): boolean {
  return role === "farmer" || canWorkWithFarmers(role);
}

export async function listSowings(
  context: SowingContext,
  fieldId: string,
  locale: Locale
): Promise<Sowing[]> {
  const { data, error } = await repository.listForField(
    context.supabase,
    context.organizationId,
    fieldId
  );
  if (error) {
    throw new Error("Unable to load sowings.");
  }
  return data.map((row) => {
    const inputs: Partial<Record<SowingInputKind, string>> = {};
    for (const kind of SOWING_INPUTS) {
      const value = row[SOWING_INPUT_COLUMNS[kind]];
      if (value) {
        inputs[kind] = value;
      }
    }
    return {
      id: row.id,
      cropName: row.crop ? (locale === "hi" ? row.crop.name_hi : row.crop.name_en) : "—",
      sownOn: row.sown_on,
      season: seasonOf(row.sown_on),
      variety: row.variety,
      inputs,
    };
  });
}

// Records a sowing. If it is the field's latest, the database also makes
// its crop the field's current crop, in the same transaction.
export async function recordSowing(
  context: SowingContext,
  fieldId: string,
  input: SowingInput
): Promise<SowingResult> {
  if (!canEditSowings(context.role)) {
    return { ok: false, error: "forbidden" };
  }
  const { error } = await repository.insert(context.supabase, {
    id: input.id,
    tenant_id: context.organizationId,
    field_id: fieldId,
    crop_id: input.cropId,
    sown_on: input.sownOn,
    variety: input.variety ?? null,
    seed_treatment: input.seedTreatment ?? null,
    basal_fertiliser: input.basalFertiliser ?? null,
    manure: input.manure ?? null,
    other_inputs: input.otherInputs ?? null,
  });
  return error ? { ok: false, error: toDomainError(error) } : { ok: true };
}

export async function deleteSowing(
  context: SowingContext,
  fieldId: string,
  id: string
): Promise<SowingResult> {
  if (!canEditSowings(context.role)) {
    return { ok: false, error: "forbidden" };
  }
  const { data, error } = await repository.remove(
    context.supabase,
    context.organizationId,
    fieldId,
    id
  );
  if (error) {
    return { ok: false, error: toDomainError(error) };
  }
  return data.length > 0 ? { ok: true } : { ok: false, error: "not_found" };
}
