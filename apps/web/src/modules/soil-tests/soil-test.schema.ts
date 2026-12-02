import { z } from "zod";

import { SOIL_PARAM_SPECS, SOIL_PARAMS, type SoilParam } from "./soil-params";

export const REPORT_BUCKET = "soil-reports";
export const REPORT_EXTENSIONS = ["pdf", "jpg", "jpeg", "png", "webp"] as const;
export const REPORT_MAX_BYTES = 10 * 1024 * 1024;
export const REPORT_TYPES: Record<string, (typeof REPORT_EXTENSIONS)[number]> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

// The Storage path of a report: `<tenant>/<field>/<file id>.<ext>`. Each
// upload gets a fresh id, so a replaced report never overwrites a file.
export function reportPath(tenantId: string, fieldId: string, fileId: string, extension: string) {
  return `${tenantId}/${fieldId}/${fileId}.${extension}`;
}

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

// Whether `path` is a report file of this field.
export function isFieldReportPath(path: string, tenantId: string, fieldId: string): boolean {
  return new RegExp(`^${tenantId}/${fieldId}/${UUID}\\.(${REPORT_EXTENSIONS.join("|")})$`).test(
    path
  );
}

// A date in India as YYYY-MM-DD: soil tests cannot be dated after it.
export function indiaDate(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);
}

const optionalText = (max: number) =>
  z.preprocess(
    (value) => (typeof value === "string" && value.trim() !== "" ? value.trim() : undefined),
    z.string().max(max).optional()
  );

const optionalNumber = (param: SoilParam) => {
  const { max, decimals } = SOIL_PARAM_SPECS[param];
  return z.preprocess(
    (value) => (value === "" || value === null || value === undefined ? undefined : Number(value)),
    z
      .number()
      .min(0)
      .max(max)
      .refine(
        (number) => Math.abs(number * 10 ** decimals - Math.round(number * 10 ** decimals)) < 1e-6,
        { message: "too many decimal places" }
      )
      .optional()
  );
};

const valueShape = Object.fromEntries(
  SOIL_PARAMS.map((param) => [param, optionalNumber(param)])
) as Record<SoilParam, ReturnType<typeof optionalNumber>>;

export type SoilValues = Partial<Record<SoilParam, number>>;

export type SoilTestInput = {
  id: string;
  testedOn: string;
  labName?: string;
  sampleId?: string;
  values: SoilValues;
  // Null removes the report; undefined keeps whatever is stored.
  reportPath: string | null | undefined;
};

// Validates the soil test form. `today` is the caller's date (YYYY-MM-DD),
// passed in so the rule is testable; one day of slack covers time zones.
export function parseSoilTestForm(
  formData: FormData,
  scope: { tenantId: string; fieldId: string; today: string }
): SoilTestInput | null {
  const latest = new Date(`${scope.today}T00:00:00Z`);
  latest.setUTCDate(latest.getUTCDate() + 1);
  const latestDay = latest.toISOString().slice(0, 10);

  const schema = z
    .object({
      id: z.uuid(),
      testedOn: z.iso
        .date()
        .refine((day) => day >= "1990-01-01" && day <= latestDay, { message: "date" }),
      labName: optionalText(120),
      sampleId: optionalText(60),
      reportPath: z.preprocess(
        (value) => (value === "" || value === null ? undefined : value),
        z.string().optional()
      ),
      removeReport: z.preprocess((value) => value === "1", z.boolean()),
      ...valueShape,
    })
    .strip();

  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return null;
  }
  const values: SoilValues = {};
  for (const param of SOIL_PARAMS) {
    const value = parsed.data[param];
    if (typeof value === "number") {
      values[param] = value;
    }
  }
  if (Object.keys(values).length === 0) {
    return null;
  }

  const { id, reportPath: path, removeReport } = parsed.data;
  if (path !== undefined && !isFieldReportPath(path, scope.tenantId, scope.fieldId)) {
    return null;
  }

  return {
    id,
    testedOn: parsed.data.testedOn,
    labName: parsed.data.labName,
    sampleId: parsed.data.sampleId,
    values,
    reportPath: path ?? (removeReport ? null : undefined),
  };
}
