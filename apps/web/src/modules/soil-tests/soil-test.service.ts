import type { SupabaseClient } from "@supabase/supabase-js";

import { toDomainError, type DomainErrorCode } from "@/lib/utils/db-errors";
import { canWorkWithFarmers } from "@/modules/farmers";
import type { OrganizationRole } from "@/modules/organizations";
import type { Database, TablesUpdate } from "@/types/database.types";

import { SOIL_PARAM_SPECS, SOIL_PARAMS } from "./soil-params";
import { isFieldReportPath, type SoilTestInput, type SoilValues } from "./soil-test.schema";
import * as repository from "./soil-test.repository";

export type SoilTestContext = {
  supabase: SupabaseClient<Database>;
  organizationId: string;
  role: OrganizationRole;
};

export type SoilTest = {
  id: string;
  testedOn: string;
  labName: string | null;
  sampleId: string | null;
  values: SoilValues;
  reportPath: string | null;
};

export type SoilTestResult = { ok: true } | { ok: false; error: DomainErrorCode };

// Who sees the add/edit controls: the farmer, and staff who manage farmers.
// The database decides for each field (ADR 0029); this only hides buttons
// that would be refused.
export function canEditSoilTests(role: OrganizationRole): boolean {
  return role === "farmer" || canWorkWithFarmers(role);
}

type Row = NonNullable<Awaited<ReturnType<typeof repository.getOne>>["data"]>;

function toSoilTest(row: Row): SoilTest {
  const values: SoilValues = {};
  for (const param of SOIL_PARAMS) {
    const value = row[SOIL_PARAM_SPECS[param].column];
    if (value !== null) {
      values[param] = Number(value);
    }
  }
  return {
    id: row.id,
    testedOn: row.tested_on,
    labName: row.lab_name,
    sampleId: row.sample_id,
    values,
    reportPath: row.report_path,
  };
}

export async function listSoilTests(
  context: SoilTestContext,
  fieldId: string
): Promise<SoilTest[]> {
  const { data, error } = await repository.listForField(
    context.supabase,
    context.organizationId,
    fieldId
  );
  if (error) {
    throw new Error("Unable to load soil tests.");
  }
  return data.map(toSoilTest);
}

export async function getSoilTest(
  context: SoilTestContext,
  fieldId: string,
  id: string
): Promise<SoilTest | null> {
  const { data, error } = await repository.getOne(
    context.supabase,
    context.organizationId,
    fieldId,
    id
  );
  if (error) {
    throw new Error("Unable to load the soil test.");
  }
  return data ? toSoilTest(data) : null;
}

// Every value column, null where the form left it empty, so an edit can
// clear a value.
function valueColumns(values: SoilValues) {
  const columns: TablesUpdate<"field_soil_tests"> = {};
  for (const param of SOIL_PARAMS) {
    columns[SOIL_PARAM_SPECS[param].column] = values[param] ?? null;
  }
  return columns;
}

export async function addSoilTest(
  context: SoilTestContext,
  fieldId: string,
  input: SoilTestInput
): Promise<SoilTestResult> {
  const { error } = await repository.insert(context.supabase, {
    id: input.id,
    tenant_id: context.organizationId,
    field_id: fieldId,
    tested_on: input.testedOn,
    lab_name: input.labName ?? null,
    sample_id: input.sampleId ?? null,
    report_path: input.reportPath ?? null,
    ...valueColumns(input.values),
  });
  if (error) {
    // The report was uploaded first; do not leave it behind.
    if (input.reportPath) {
      await repository.removeReportFile(context.supabase, input.reportPath);
    }
    return { ok: false, error: toDomainError(error) };
  }
  return { ok: true };
}

export async function updateSoilTest(
  context: SoilTestContext,
  fieldId: string,
  input: SoilTestInput
): Promise<SoilTestResult> {
  const current = await getSoilTest(context, fieldId, input.id);
  if (!current) {
    return { ok: false, error: "not_found" };
  }
  const changes: TablesUpdate<"field_soil_tests"> = {
    tested_on: input.testedOn,
    lab_name: input.labName ?? null,
    sample_id: input.sampleId ?? null,
    ...valueColumns(input.values),
  };
  if (input.reportPath !== undefined) {
    changes.report_path = input.reportPath;
  }
  const { data, error } = await repository.update(
    context.supabase,
    context.organizationId,
    fieldId,
    input.id,
    changes
  );
  if (error || data.length === 0) {
    if (input.reportPath) {
      await repository.removeReportFile(context.supabase, input.reportPath);
    }
    return { ok: false, error: error ? toDomainError(error) : "forbidden" };
  }
  // A replaced or removed report: the old file goes.
  if (input.reportPath !== undefined && current.reportPath) {
    await repository.removeReportFile(context.supabase, current.reportPath);
  }
  return { ok: true };
}

export async function deleteSoilTest(
  context: SoilTestContext,
  fieldId: string,
  id: string
): Promise<SoilTestResult> {
  const current = await getSoilTest(context, fieldId, id);
  if (!current) {
    return { ok: false, error: "not_found" };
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
  if (data.length === 0) {
    return { ok: false, error: "forbidden" };
  }
  if (current.reportPath) {
    await repository.removeReportFile(context.supabase, current.reportPath);
  }
  return { ok: true };
}

// Removes a report uploaded for a form the server then refused, so it is
// not left behind. Only paths of this field; Storage RLS decides the rest.
export async function discardUploadedReport(
  context: SoilTestContext,
  fieldId: string,
  path: unknown
): Promise<void> {
  if (typeof path === "string" && isFieldReportPath(path, context.organizationId, fieldId)) {
    await repository.removeReportFile(context.supabase, path);
  }
}

// A short-lived link to a test's report, or null when there is none or the
// caller may not read it.
export async function reportLink(
  context: SoilTestContext,
  fieldId: string,
  id: string
): Promise<string | null> {
  const test = await getSoilTest(context, fieldId, id);
  if (!test?.reportPath) {
    return null;
  }
  const { data, error } = await repository.signReportUrl(context.supabase, test.reportPath, 300);
  return error ? null : data.signedUrl;
}
