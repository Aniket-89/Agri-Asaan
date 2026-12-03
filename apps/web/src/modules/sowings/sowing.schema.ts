import { z } from "zod";

// What was applied at sowing, one optional box each (ADR 0033). The keys
// are the form field names; the columns are their snake_case forms.
export const SOWING_INPUTS = ["seedTreatment", "basalFertiliser", "manure", "otherInputs"] as const;
export type SowingInputKind = (typeof SOWING_INPUTS)[number];

export const SOWING_INPUT_COLUMNS = {
  seedTreatment: "seed_treatment",
  basalFertiliser: "basal_fertiliser",
  manure: "manure",
  otherInputs: "other_inputs",
} as const satisfies Record<SowingInputKind, string>;

export const VARIETY_MAX = 80;
export const INPUT_MAX = 200;

const optionalText = (max: number) =>
  z.preprocess(
    (value) => (typeof value === "string" && value.trim() !== "" ? value.trim() : undefined),
    z.string().max(max).optional()
  );

const DATE = /^\d{4}-\d{2}-\d{2}$/;

function sowingSchema(today: string) {
  return z.object({
    id: z.uuid(),
    cropId: z.uuid(),
    // Not before 1990 and not after tomorrow (time zones); the database
    // checks both again.
    sownOn: z
      .string()
      .regex(DATE)
      .refine((day) => day >= "1990-01-01" && day <= nextDay(today)),
    variety: optionalText(VARIETY_MAX),
    seedTreatment: optionalText(INPUT_MAX),
    basalFertiliser: optionalText(INPUT_MAX),
    manure: optionalText(INPUT_MAX),
    otherInputs: optionalText(INPUT_MAX),
  });
}

export type SowingInput = z.infer<ReturnType<typeof sowingSchema>>;

function nextDay(day: string): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

const DETAIL_KEYS = ["sownOn", "variety", ...SOWING_INPUTS] as const;

// Whether any sowing detail was filled in, for the optional section of the
// add-field form: an untouched section adds the field without a sowing.
export function hasSowingDetails(formData: FormData): boolean {
  return DETAIL_KEYS.some((key) => {
    const value = formData.get(key);
    return typeof value === "string" && value.trim() !== "";
  });
}

// Reads a sowing from a form. The id is generated on the form so a repeated
// submit cannot record it twice. On the add-field form the crop is the
// field's own, passed as `cropId`. Returns null when the input is invalid.
export function parseSowingForm(
  formData: FormData,
  options: { today: string; cropId?: string }
): SowingInput | null {
  const parsed = sowingSchema(options.today).safeParse({
    id: formData.get("sowingId"),
    cropId: options.cropId ?? formData.get("cropId"),
    sownOn: formData.get("sownOn"),
    variety: formData.get("variety"),
    seedTreatment: formData.get("seedTreatment"),
    basalFertiliser: formData.get("basalFertiliser"),
    manure: formData.get("manure"),
    otherInputs: formData.get("otherInputs"),
  });
  return parsed.success ? parsed.data : null;
}

// The optional sowing section of the add-field form: nothing filled in is
// no sowing; something filled in must be a valid sowing of the field's crop.
export function readOptionalSowing(
  formData: FormData,
  options: { today: string; cropId: string }
): { ok: true; input: SowingInput | null } | { ok: false } {
  if (!hasSowingDetails(formData)) {
    return { ok: true, input: null };
  }
  const input = parseSowingForm(formData, options);
  return input ? { ok: true, input } : { ok: false };
}
