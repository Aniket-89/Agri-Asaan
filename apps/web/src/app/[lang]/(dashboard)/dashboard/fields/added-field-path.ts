import type { DomainErrorCode } from "@/lib/utils/db-errors";

// Where to go after a field is added (ADR 0025, ADR 0033). The field exists
// either way; if the boundary or the sowing drawn or filled in with it was
// not saved, the page where it can be fixed opens with the reason.
export function addedFieldPath(
  fieldId: string,
  problems: { boundary: DomainErrorCode | null; sowing: DomainErrorCode | null },
  successPath: string
): string {
  if (problems.boundary) {
    return `/dashboard/fields/${fieldId}/boundary?error=${problems.boundary}&added=1`;
  }
  if (problems.sowing) {
    return `/dashboard/fields/${fieldId}?sowingError=${problems.sowing}&sowingAdd=1&fieldAdded=1#sowing`;
  }
  return successPath;
}
