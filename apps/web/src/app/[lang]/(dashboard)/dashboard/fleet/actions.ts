"use server";

import { redirect } from "next/navigation";
import type { z } from "zod";

import { localizedPath } from "@/lib/i18n/request-locale";
import {
  addDrone,
  droneInputSchema,
  droneStatusInputSchema,
  setDroneStatus,
  type FleetResult,
} from "@/modules/drones";
import { getActiveMembershipContext, type ActiveMembershipContext } from "@/modules/organizations";
import {
  pilotAvailabilityInputSchema,
  pilotInviteInputSchema,
  setPilotAvailability,
} from "@/modules/pilots";
import { invitePilot } from "@/modules/pilots/pilot-invite.service";

const FLEET_PATH = "/dashboard/fleet";

async function runFleetAction<Schema extends z.ZodType>(
  formData: FormData,
  schema: Schema,
  fields: string[],
  operation: (context: ActiveMembershipContext, input: z.infer<Schema>) => Promise<FleetResult>,
  // Where a form on a pilot or drone page returns to (returnTo=detail).
  detailPath?: (input: z.infer<Schema>) => string
): Promise<never> {
  const context = await getActiveMembershipContext();
  if (!context) {
    redirect(await localizedPath("/login"));
  }

  const parsed = schema.safeParse(
    Object.fromEntries(fields.map((field) => [field, formData.get(field)]))
  );
  if (!parsed.success) {
    redirect(await localizedPath(`${FLEET_PATH}?error=invalid`));
  }

  const result = await operation(context, parsed.data);
  // Built from validated ids only, never from a client-supplied path.
  const base =
    detailPath && formData.get("returnTo") === "detail" ? detailPath(parsed.data) : FLEET_PATH;
  redirect(
    await localizedPath(result.ok ? `${base}?status=saved` : `${base}?error=${result.error}`)
  );
}

export async function addDroneAction(formData: FormData) {
  await runFleetAction(formData, droneInputSchema, ["uid", "model", "homeRegionId"], addDrone);
}

export async function setDroneStatusAction(formData: FormData) {
  await runFleetAction(
    formData,
    droneStatusInputSchema,
    ["droneId", "status"],
    setDroneStatus,
    (input) => `${FLEET_PATH}/drones/${input.droneId}`
  );
}

export async function setPilotAvailabilityAction(formData: FormData) {
  await runFleetAction(
    formData,
    pilotAvailabilityInputSchema,
    ["userId", "isActive"],
    setPilotAvailability,
    (input) => `${FLEET_PATH}/pilots/${input.userId}`
  );
}

export async function invitePilotAction(formData: FormData) {
  const context = await getActiveMembershipContext();
  if (!context) {
    redirect(await localizedPath("/login"));
  }

  const parsed = pilotInviteInputSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    homeRegionId: formData.get("homeRegionId"),
    licenseNumber: formData.get("licenseNumber"),
  });
  if (!parsed.success) {
    redirect(await localizedPath(`${FLEET_PATH}?inviteError=invalid`));
  }

  const result = await invitePilot(context, parsed.data);
  redirect(
    await localizedPath(
      result.ok ? `${FLEET_PATH}?status=invited` : `${FLEET_PATH}?inviteError=${result.error}`
    )
  );
}
