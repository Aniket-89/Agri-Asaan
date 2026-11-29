// Crop groups for the crop picker, in the order they are shown. Matches the
// tenant_crops_category_known check in the database; anything unexpected is
// shown under "other" rather than dropped.
export const CROP_CATEGORIES = [
  "cereal",
  "pulse",
  "oilseed",
  "cash",
  "vegetable",
  "spice",
  "fruit",
  "fodder",
  "other",
] as const;

export type CropCategory = (typeof CROP_CATEGORIES)[number];

export type CropOption = { id: string; name: string };

export type CropGroup = { category: CropCategory; crops: CropOption[] };

const isCategory = (value: string): value is CropCategory =>
  (CROP_CATEGORIES as readonly string[]).includes(value);

// Groups crops (already in display order) by category, in CROP_CATEGORIES
// order, leaving out empty groups.
export function groupCrops(crops: readonly (CropOption & { category: string })[]): CropGroup[] {
  const byCategory = new Map<CropCategory, CropOption[]>();
  for (const { category, id, name } of crops) {
    const key = isCategory(category) ? category : "other";
    byCategory.set(key, [...(byCategory.get(key) ?? []), { id, name }]);
  }
  return CROP_CATEGORIES.flatMap((category) => {
    const list = byCategory.get(category);
    return list ? [{ category, crops: list }] : [];
  });
}
