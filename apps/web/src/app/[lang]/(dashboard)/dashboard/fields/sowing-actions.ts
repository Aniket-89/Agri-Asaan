"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { localizedPath } from "@/lib/i18n/request-locale";
import { getActiveMembershipContext } from "@/modules/organizations";
import { indiaDate } from "@/modules/soil-tests";
import { deleteSowing, parseSowingForm, recordSowing } from "@/modules/sowings";

function fieldPage(fieldId: string, query: string) {
  return localizedPath(`/dashboard/fields/${fieldId}?${query}#sowing`);
}

// Records a sowing from the field page (ADR 0033). The field id is bound by
// the page; RLS decides whether the caller may edit that field.
export async function recordSowingAction(fieldId: string, formData: FormData) {
  const context = await getActiveMembershipContext();
  if (!context) {
    redirect(await localizedPath("/login"));
  }
  const id = z.uuid().safeParse(fieldId);
  if (!id.success) {
    redirect(await localizedPath("/dashboard"));
  }
  const input = parseSowingForm(formData, { today: indiaDate(new Date()) });
  if (!input) {
    redirect(await fieldPage(id.data, "sowingError=invalid&sowingAdd=1"));
  }
  const result = await recordSowing(context, id.data, input);
  redirect(
    await fieldPage(
      id.data,
      result.ok ? "status=sowingSaved" : `sowingError=${result.error}&sowingAdd=1`
    )
  );
}

export async function deleteSowingAction(fieldId: string, sowingId: string) {
  const context = await getActiveMembershipContext();
  if (!context) {
    redirect(await localizedPath("/login"));
  }
  const ids = z.object({ fieldId: z.uuid(), sowingId: z.uuid() }).safeParse({ fieldId, sowingId });
  if (!ids.success) {
    redirect(await localizedPath("/dashboard"));
  }
  const result = await deleteSowing(context, ids.data.fieldId, ids.data.sowingId);
  redirect(
    await fieldPage(
      ids.data.fieldId,
      result.ok ? "status=sowingDeleted" : `sowingError=${result.error}`
    )
  );
}
