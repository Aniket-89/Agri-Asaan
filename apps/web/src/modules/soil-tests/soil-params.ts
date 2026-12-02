// Soil Health Card parameters and their general rating ranges (ADR 0029).
// Pure data and functions only.
//
// Ranges follow the commonly published Soil Health Card norms for India.
// They are general guides, not crop advice: the screen says so.

export const SOIL_PARAMS = [
  "ph",
  "ec",
  "organicCarbon",
  "nitrogen",
  "phosphorus",
  "potassium",
  "sulphur",
  "zinc",
  "iron",
  "copper",
  "manganese",
  "boron",
] as const;
export type SoilParam = (typeof SOIL_PARAMS)[number];

export type SoilUnit = "none" | "dsm" | "percent" | "kgHa" | "ppm";

type ParamSpec = {
  // Database column.
  column:
    | "ph"
    | "ec_ds_m"
    | "organic_carbon_pct"
    | "nitrogen_kg_ha"
    | "phosphorus_kg_ha"
    | "potassium_kg_ha"
    | "sulphur_ppm"
    | "zinc_ppm"
    | "iron_ppm"
    | "copper_ppm"
    | "manganese_ppm"
    | "boron_ppm";
  unit: SoilUnit;
  // Accepted range and decimals, matching the database column.
  max: number;
  decimals: number;
  group: "main" | "micro";
};

export const SOIL_PARAM_SPECS: Record<SoilParam, ParamSpec> = {
  ph: { column: "ph", unit: "none", max: 14, decimals: 2, group: "main" },
  ec: { column: "ec_ds_m", unit: "dsm", max: 100, decimals: 2, group: "main" },
  organicCarbon: {
    column: "organic_carbon_pct",
    unit: "percent",
    max: 20,
    decimals: 2,
    group: "main",
  },
  nitrogen: { column: "nitrogen_kg_ha", unit: "kgHa", max: 5000, decimals: 1, group: "main" },
  phosphorus: { column: "phosphorus_kg_ha", unit: "kgHa", max: 1000, decimals: 1, group: "main" },
  potassium: { column: "potassium_kg_ha", unit: "kgHa", max: 5000, decimals: 1, group: "main" },
  sulphur: { column: "sulphur_ppm", unit: "ppm", max: 1000, decimals: 2, group: "micro" },
  zinc: { column: "zinc_ppm", unit: "ppm", max: 100, decimals: 2, group: "micro" },
  iron: { column: "iron_ppm", unit: "ppm", max: 1000, decimals: 2, group: "micro" },
  copper: { column: "copper_ppm", unit: "ppm", max: 100, decimals: 2, group: "micro" },
  manganese: { column: "manganese_ppm", unit: "ppm", max: 1000, decimals: 2, group: "micro" },
  boron: { column: "boron_ppm", unit: "ppm", max: 100, decimals: 2, group: "micro" },
};

export type SoilLevel =
  | "low"
  | "medium"
  | "high"
  | "deficient"
  | "sufficient"
  | "stronglyAcidic"
  | "acidic"
  | "neutral"
  | "alkaline"
  | "stronglyAlkaline"
  | "normal"
  | "caution"
  | "injurious";

// How a level reads at a glance: fine, worth a look, or a problem.
export type SoilTone = "good" | "watch" | "poor";

export type SoilRating = { level: SoilLevel; tone: SoilTone };

// Low / medium / high below `low` and from `high` upwards.
function lowMediumHigh(value: number, low: number, high: number): SoilRating {
  if (value < low) {
    return { level: "low", tone: "poor" };
  }
  return value <= high ? { level: "medium", tone: "watch" } : { level: "high", tone: "good" };
}

// Micronutrients and sulphur: deficient below the critical limit.
function criticalLimit(value: number, limit: number): SoilRating {
  return value < limit
    ? { level: "deficient", tone: "poor" }
    : { level: "sufficient", tone: "good" };
}

export function rateSoilValue(param: SoilParam, value: number): SoilRating {
  switch (param) {
    case "ph":
      if (value < 5.5) return { level: "stronglyAcidic", tone: "poor" };
      if (value < 6.5) return { level: "acidic", tone: "watch" };
      if (value <= 7.5) return { level: "neutral", tone: "good" };
      if (value <= 8.5) return { level: "alkaline", tone: "watch" };
      return { level: "stronglyAlkaline", tone: "poor" };
    case "ec":
      if (value < 1) return { level: "normal", tone: "good" };
      return value <= 3
        ? { level: "caution", tone: "watch" }
        : { level: "injurious", tone: "poor" };
    case "organicCarbon":
      return lowMediumHigh(value, 0.5, 0.75);
    case "nitrogen":
      return lowMediumHigh(value, 280, 560);
    case "phosphorus":
      return lowMediumHigh(value, 10, 25);
    case "potassium":
      return lowMediumHigh(value, 110, 280);
    case "sulphur":
      return criticalLimit(value, 10);
    case "zinc":
      return criticalLimit(value, 0.6);
    case "iron":
      return criticalLimit(value, 4.5);
    case "copper":
      return criticalLimit(value, 0.2);
    case "manganese":
      return criticalLimit(value, 2);
    case "boron":
      return criticalLimit(value, 0.5);
  }
}
