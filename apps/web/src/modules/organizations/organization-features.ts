import { cache } from "react";

import type { ActiveMembershipContext } from "./organization.service";

// Product modules an organization can have switched on (organization
// configuration, AGENTS.md 6.3). They decide what is shown, never who may
// read what: RLS protects the data either way.
export type OrganizationFeature =
  "crop_monitoring" | "drone_spraying" | "drone_scan" | "farmer_self_registration";

// The organization's switched-on features, read once per request. A feature
// with no row is off.
const loadEnabledFeatures = cache(
  async (
    supabase: ActiveMembershipContext["supabase"],
    organizationId: string
  ): Promise<ReadonlySet<string>> => {
    const { data, error } = await supabase
      .from("organization_features")
      .select("feature_key")
      .eq("tenant_id", organizationId)
      .eq("enabled", true);
    if (error) {
      throw new Error("Unable to load organization features.");
    }
    return new Set(data.map((row) => row.feature_key));
  }
);

export async function hasFeature(
  context: Pick<ActiveMembershipContext, "supabase" | "organizationId">,
  feature: OrganizationFeature
): Promise<boolean> {
  return (await loadEnabledFeatures(context.supabase, context.organizationId)).has(feature);
}
