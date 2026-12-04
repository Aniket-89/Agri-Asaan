"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { localizedPath } from "@/lib/i18n/request-locale";
import { requirePlatformRole } from "@/modules/platform";

const updateFeaturesSchema = z.object({
  organizationId: z.uuid(),
  enabledFeatures: z
    .array(z.enum(["crop_monitoring", "drone_spraying", "drone_scan", "farmer_self_registration"]))
    .default([]),
});

export async function updateOrganizationFeaturesAction(formData: FormData) {
  const context = await requirePlatformRole(["platform_owner", "system_admin"]);
  const parsed = updateFeaturesSchema.safeParse({
    organizationId: formData.get("organizationId"),
    enabledFeatures: formData.getAll("enabledFeatures"),
  });

  if (!parsed.success) {
    redirect(await localizedPath("/platform/organizations"));
  }

  const organizationId = parsed.data.organizationId;
  const featureKeys = [
    "crop_monitoring",
    "drone_spraying",
    "drone_scan",
    "farmer_self_registration",
  ] as const;
  const enabled = new Set(parsed.data.enabledFeatures);

  const { error } = await context.supabase.from("organization_features").upsert(
    featureKeys.map((featureKey) => ({
      tenant_id: organizationId,
      feature_key: featureKey,
      enabled: enabled.has(featureKey),
    })),
    { onConflict: "tenant_id,feature_key" }
  );

  redirect(
    await localizedPath(
      `/platform/organizations/${organizationId}?status=${error ? "features_failed" : "features_updated"}`
    )
  );
}
