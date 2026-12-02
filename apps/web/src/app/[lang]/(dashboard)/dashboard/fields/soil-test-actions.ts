"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { localizedPath } from "@/lib/i18n/request-locale";
import { getActiveMembershipContext } from "@/modules/organizations";
import {
  addSoilTest,
  deleteSoilTest,
  discardUploadedReport,
  indiaDate,
  parseSoilTestForm,
  updateSoilTest,
} from "@/modules/soil-tests";

function fieldPage(fieldId: string, query: string) {
  return localizedPath(`/dashboard/fields/${fieldId}?${query}#soil-tests`);
}

// Adds or edits a soil test (ADR 0029). The field id and mode are bound by
// the page; RLS decides whether the caller may edit that field. A report
// file, if any, was uploaded from the browser under the same rules.
export async function saveSoilTestAction(
  fieldId: string,
  mode: "add" | "edit",
  formData: FormData
) {
  const context = await getActiveMembershipContext();
  if (!context) {
    redirect(await localizedPath("/login"));
  }
  const id = z.uuid().safeParse(fieldId);
  if (!id.success) {
    redirect(await localizedPath("/dashboard"));
  }
  const input = parseSoilTestForm(formData, {
    tenantId: context.organizationId,
    fieldId: id.data,
    today: indiaDate(new Date()),
  });
  if (!input) {
    await discardUploadedReport(context, id.data, formData.get("reportPath"));
    const testId = z.uuid().safeParse(formData.get("id"));
    const retry = mode === "add" ? "soilAdd=1" : testId.success ? `soilEdit=${testId.data}` : "";
    redirect(await fieldPage(id.data, `soilError=invalid&${retry}`));
  }
  const result =
    mode === "add"
      ? await addSoilTest(context, id.data, input)
      : await updateSoilTest(context, id.data, input);
  redirect(
    await fieldPage(id.data, result.ok ? "status=soilTestSaved" : `soilError=${result.error}`)
  );
}

export async function deleteSoilTestAction(fieldId: string, testId: string) {
  const context = await getActiveMembershipContext();
  if (!context) {
    redirect(await localizedPath("/login"));
  }
  const ids = z.object({ fieldId: z.uuid(), testId: z.uuid() }).safeParse({ fieldId, testId });
  if (!ids.success) {
    redirect(await localizedPath("/dashboard"));
  }
  const result = await deleteSoilTest(context, ids.data.fieldId, ids.data.testId);
  redirect(
    await fieldPage(
      ids.data.fieldId,
      result.ok ? "status=soilTestDeleted" : `soilError=${result.error}`
    )
  );
}
