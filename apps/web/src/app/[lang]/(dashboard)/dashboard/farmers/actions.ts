"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { localizedPath } from "@/lib/i18n/request-locale";
import { parseBoundaryInput } from "@/lib/maps/boundary";
import {
  farmerInputSchema,
  farmerPlacementSchema,
  placeFarmer,
  registerFarmer,
} from "@/modules/farmers";
import { addField, fieldInputSchema } from "@/modules/fields";
import { getActiveMembershipContext } from "@/modules/organizations";
import { indiaDate } from "@/modules/soil-tests";
import { readOptionalSowing, recordSowing } from "@/modules/sowings";

import { addedFieldPath } from "../fields/added-field-path";

const FARMERS_PATH = "/dashboard/farmers";

const formValues = (formData: FormData, fields: string[]) =>
  Object.fromEntries(fields.map((field) => [field, formData.get(field)]));

export async function registerFarmerAction(formData: FormData) {
  const context = await getActiveMembershipContext();
  if (!context) {
    redirect(await localizedPath("/login"));
  }

  const parsed = farmerInputSchema.safeParse(
    formValues(formData, [
      "id",
      "villageId",
      "fullName",
      "phone",
      "subdistrictCode",
      "pincode",
      "locality",
      "addressLine",
      "consent",
    ])
  );
  if (!parsed.success) {
    redirect(await localizedPath(`${FARMERS_PATH}/new?error=invalid`));
  }

  const result = await registerFarmer(context, parsed.data);
  redirect(
    await localizedPath(
      result.ok ? `${FARMERS_PATH}/${result.farmerId}` : `${FARMERS_PATH}/new?error=${result.error}`
    )
  );
}

export async function addFieldAction(formData: FormData) {
  const context = await getActiveMembershipContext();
  if (!context) {
    redirect(await localizedPath("/login"));
  }

  const values = formValues(formData, [
    "farmerId",
    "name",
    "cropId",
    "areaAcres",
    "latitude",
    "longitude",
  ]);
  // Validate the farmer id on its own so a bad field entry returns the user
  // to the same farmer page; an unvalidated id never reaches a redirect.
  const farmerId = z.uuid().safeParse(values.farmerId);
  const farmerPath = farmerId.success ? `${FARMERS_PATH}/${farmerId.data}` : FARMERS_PATH;
  const parsed = fieldInputSchema.safeParse(values);
  // The optional sowing details (ADR 0033) are checked before the field is
  // added, so a mistake there adds nothing.
  const sowing = parsed.success
    ? readOptionalSowing(formData, { today: indiaDate(new Date()), cropId: parsed.data.cropId })
    : null;
  if (!parsed.success || !sowing?.ok) {
    redirect(await localizedPath(`${farmerPath}?error=invalid&add=1`));
  }

  const result = await addField(context, parsed.data, parseBoundaryInput(formData.get("boundary")));
  if (!result.ok) {
    redirect(await localizedPath(`${farmerPath}?error=${result.error}&add=1`));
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
        `${farmerPath}?status=saved`
      )
    )
  );
}

export async function placeFarmerAction(formData: FormData) {
  const context = await getActiveMembershipContext();
  if (!context) {
    redirect(await localizedPath("/login"));
  }

  const values = formValues(formData, ["farmerId", "villageId"]);
  const farmerId = z.uuid().safeParse(values.farmerId);
  const farmerPath = farmerId.success ? `${FARMERS_PATH}/${farmerId.data}` : FARMERS_PATH;
  const parsed = farmerPlacementSchema.safeParse(values);
  if (!parsed.success) {
    redirect(await localizedPath(`${farmerPath}?error=invalid`));
  }

  const result = await placeFarmer(context, parsed.data);
  redirect(
    await localizedPath(
      result.ok ? `${farmerPath}?status=placed` : `${farmerPath}?error=${result.error}`
    )
  );
}
