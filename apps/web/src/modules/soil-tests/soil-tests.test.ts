import { describe, expect, it } from "vitest";

import { rateSoilValue, SOIL_PARAMS } from "./soil-params";
import { indiaDate, isFieldReportPath, parseSoilTestForm, reportPath } from "./soil-test.schema";

const TENANT = "11111111-1111-4111-8111-111111111111";
const FIELD = "22222222-2222-4222-8222-222222222222";
const OTHER_FIELD = "33333333-3333-4333-8333-333333333333";
const TEST = "44444444-4444-4444-8444-444444444444";
const FILE = "55555555-5555-4555-8555-555555555555";
const SCOPE = { tenantId: TENANT, fieldId: FIELD, today: "2026-12-02" };

function form(entries: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(entries)) {
    data.set(key, value);
  }
  return data;
}

describe("rateSoilValue", () => {
  it.each([
    ["ph", 5.0, "stronglyAcidic"],
    ["ph", 6.0, "acidic"],
    ["ph", 6.5, "neutral"],
    ["ph", 7.5, "neutral"],
    ["ph", 8.0, "alkaline"],
    ["ph", 9.0, "stronglyAlkaline"],
    ["ec", 0.4, "normal"],
    ["ec", 2, "caution"],
    ["ec", 3.5, "injurious"],
    ["organicCarbon", 0.4, "low"],
    ["organicCarbon", 0.5, "medium"],
    ["organicCarbon", 0.75, "medium"],
    ["organicCarbon", 0.8, "high"],
    ["nitrogen", 279, "low"],
    ["nitrogen", 280, "medium"],
    ["nitrogen", 561, "high"],
    ["phosphorus", 9.9, "low"],
    ["phosphorus", 26, "high"],
    ["potassium", 109, "low"],
    ["potassium", 200, "medium"],
    ["sulphur", 9.9, "deficient"],
    ["sulphur", 10, "sufficient"],
    ["zinc", 0.59, "deficient"],
    ["zinc", 0.6, "sufficient"],
    ["iron", 4.4, "deficient"],
    ["copper", 0.2, "sufficient"],
    ["manganese", 1.9, "deficient"],
    ["boron", 0.5, "sufficient"],
  ] as const)("%s %d is %s", (param, value, level) => {
    expect(rateSoilValue(param, value).level).toBe(level);
  });

  it("marks low nutrients as poor and high ones as good", () => {
    expect(rateSoilValue("nitrogen", 100).tone).toBe("poor");
    expect(rateSoilValue("nitrogen", 400).tone).toBe("watch");
    expect(rateSoilValue("nitrogen", 600).tone).toBe("good");
  });

  it("rates every parameter", () => {
    for (const param of SOIL_PARAMS) {
      expect(rateSoilValue(param, 1)).toHaveProperty("level");
    }
  });
});

describe("indiaDate", () => {
  it("uses India's date, not UTC", () => {
    expect(indiaDate(new Date("2026-12-01T20:00:00Z"))).toBe("2026-12-02");
    expect(indiaDate(new Date("2026-12-01T10:00:00Z"))).toBe("2026-12-01");
  });
});

describe("isFieldReportPath", () => {
  it("accepts a report of this field", () => {
    expect(isFieldReportPath(reportPath(TENANT, FIELD, FILE, "pdf"), TENANT, FIELD)).toBe(true);
    expect(isFieldReportPath(reportPath(TENANT, FIELD, FILE, "jpg"), TENANT, FIELD)).toBe(true);
  });

  it("refuses another field, other extensions, and look-alikes", () => {
    expect(isFieldReportPath(reportPath(TENANT, OTHER_FIELD, FILE, "pdf"), TENANT, FIELD)).toBe(
      false
    );
    expect(isFieldReportPath(reportPath(TENANT, FIELD, FILE, "exe"), TENANT, FIELD)).toBe(false);
    expect(isFieldReportPath(`${TENANT}/${FIELD}/${FILE}xpdf`, TENANT, FIELD)).toBe(false);
    expect(isFieldReportPath(`${TENANT}/${FIELD}/../x/${FILE}.pdf`, TENANT, FIELD)).toBe(false);
  });
});

describe("parseSoilTestForm", () => {
  it("reads a test with some values, leaving empty ones out", () => {
    const input = parseSoilTestForm(
      form({
        id: TEST,
        testedOn: "2026-11-20",
        labName: "  Fake Lab  ",
        sampleId: "",
        ph: "7.8",
        nitrogen: "240",
        zinc: "",
      }),
      SCOPE
    );
    expect(input).toEqual({
      id: TEST,
      testedOn: "2026-11-20",
      labName: "Fake Lab",
      sampleId: undefined,
      values: { ph: 7.8, nitrogen: 240 },
      reportPath: undefined,
    });
  });

  it("needs at least one value", () => {
    expect(parseSoilTestForm(form({ id: TEST, testedOn: "2026-11-20" }), SCOPE)).toBeNull();
  });

  it("refuses values out of range or with too many decimals", () => {
    const base = { id: TEST, testedOn: "2026-11-20" };
    expect(parseSoilTestForm(form({ ...base, ph: "14.5" }), SCOPE)).toBeNull();
    expect(parseSoilTestForm(form({ ...base, nitrogen: "-1" }), SCOPE)).toBeNull();
    expect(parseSoilTestForm(form({ ...base, ph: "7.123" }), SCOPE)).toBeNull();
    expect(parseSoilTestForm(form({ ...base, ph: "abc" }), SCOPE)).toBeNull();
  });

  it("allows tomorrow (time zones) but not later", () => {
    const values = { id: TEST, ph: "7" };
    expect(parseSoilTestForm(form({ ...values, testedOn: "2026-12-03" }), SCOPE)).not.toBeNull();
    expect(parseSoilTestForm(form({ ...values, testedOn: "2026-12-04" }), SCOPE)).toBeNull();
    expect(parseSoilTestForm(form({ ...values, testedOn: "1989-12-31" }), SCOPE)).toBeNull();
  });

  it("takes a report path of this field only", () => {
    const base = { id: TEST, testedOn: "2026-11-20", ph: "7" };
    const own = reportPath(TENANT, FIELD, FILE, "png");
    expect(parseSoilTestForm(form({ ...base, reportPath: own }), SCOPE)?.reportPath).toBe(own);
    expect(
      parseSoilTestForm(
        form({ ...base, reportPath: reportPath(TENANT, OTHER_FIELD, FILE, "png") }),
        SCOPE
      )
    ).toBeNull();
  });

  it("removes the report only when asked and no new file was chosen", () => {
    const base = { id: TEST, testedOn: "2026-11-20", ph: "7" };
    expect(parseSoilTestForm(form({ ...base, removeReport: "1" }), SCOPE)?.reportPath).toBeNull();
    expect(parseSoilTestForm(form(base), SCOPE)?.reportPath).toBeUndefined();
    const own = reportPath(TENANT, FIELD, FILE, "pdf");
    expect(
      parseSoilTestForm(form({ ...base, removeReport: "1", reportPath: own }), SCOPE)?.reportPath
    ).toBe(own);
  });
});
