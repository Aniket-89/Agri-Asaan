"use server";

import { redirect } from "next/navigation";

import { localizedPath } from "@/lib/i18n/request-locale";
import { parseBoundaryInput } from "@/lib/maps/boundary";
import { getOwnFarmer } from "@/modules/bookings";
import { addField, fieldInputSchema } from "@/modules/fields";
import { getActiveMembershipContext } from "@/modules/organizations";
import { indiaDate } from "@/modules/soil-tests";
import { readOptionalSowing, recordSowing } from "@/modules/sowings";

import { addedFieldPath } from "../fields/added-field-path";

const MY_FARM_PATH = "/dashboard/my-farm";

// A farmer adds a field to their own record (ADR 0021). The farmer id comes
// from the session, never from the form.
export async function addOwnFieldAction(formData: FormData) {
  const context = await getActiveMembershipContext();
  if (!context) {
    redirect(await localizedPath("/login"));
  }
  const own = await getOwnFarmer(context);
  if (!own) {
    redirect(await localizedPath(`${MY_FARM_PATH}?fieldError=forbidden`));
  }

  const parsed = fieldInputSchema.safeParse({
    farmerId: own.id,
    name: formData.get("name"),
    cropId: formData.get("cropId"),
    areaAcres: formData.get("areaAcres"),
    latitude: formData.get("latitude"),
    longitude: formData.get("longitude"),
  });
  // The optional sowing details (ADR 0033) are checked before the field is
  // added, so a mistake there adds nothing.
  const sowing = parsed.success
    ? readOptionalSowing(formData, { today: indiaDate(new Date()), cropId: parsed.data.cropId })
    : null;
  if (!parsed.success || !sowing?.ok) {
    redirect(await localizedPath(`${MY_FARM_PATH}?fieldError=invalid`));
  }

  const result = await addField(context, parsed.data, parseBoundaryInput(formData.get("boundary")));
  if (!result.ok) {
    redirect(await localizedPath(`${MY_FARM_PATH}?fieldError=${result.error}`));
  }
  const sowingResult = sowing.input
    ? await recordSowing(context, result.fieldId, sowing.input)
    : null;
  redirect(
    await localizedPath(
      addedFieldPath(
        result.fieldId,
        {
          boundary: result.boundaryError,
          sowing: sowingResult && !sowingResult.ok ? sowingResult.error : null,
        },
        `${MY_FARM_PATH}?status=fieldSaved`
      )
    )
  );
}
