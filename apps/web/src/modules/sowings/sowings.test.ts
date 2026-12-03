import { describe, expect, it } from "vitest";

import { seasonOf } from "./season";
import { hasSowingDetails, parseSowingForm, readOptionalSowing } from "./sowing.schema";

const ID = "d9d00000-0000-4000-8000-000000000001";
const CROP = "d9c00000-0000-4000-8000-000000000001";
const TODAY = "2026-12-03";

function form(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) {
    data.set(key, value);
  }
  return data;
}

describe("seasonOf", () => {
  it("names June to October Kharif", () => {
    expect(seasonOf("2026-06-01")).toEqual({ season: "kharif", years: "2026" });
    expect(seasonOf("2026-10-31")).toEqual({ season: "kharif", years: "2026" });
  });

  it("names April and May Zaid", () => {
    expect(seasonOf("2026-04-10")).toEqual({ season: "zaid", years: "2026" });
    expect(seasonOf("2026-05-31")).toEqual({ season: "zaid", years: "2026" });
  });

  it("names November to March Rabi, spanning the turn of the year", () => {
    expect(seasonOf("2025-11-15")).toEqual({ season: "rabi", years: "2025–26" });
    expect(seasonOf("2026-01-05")).toEqual({ season: "rabi", years: "2025–26" });
    expect(seasonOf("2026-03-31")).toEqual({ season: "rabi", years: "2025–26" });
    expect(seasonOf("2099-12-01")).toEqual({ season: "rabi", years: "2099–00" });
  });
});

describe("parseSowingForm", () => {
  it("reads a sowing with trimmed text and drops empty boxes", () => {
    const input = parseSowingForm(
      form({
        sowingId: ID,
        cropId: CROP,
        sownOn: "2026-11-20",
        variety: "  HD 2967 ",
        basalFertiliser: "DAP 50 kg per acre",
        manure: "   ",
      }),
      { today: TODAY }
    );
    expect(input).toEqual({
      id: ID,
      cropId: CROP,
      sownOn: "2026-11-20",
      variety: "HD 2967",
      seedTreatment: undefined,
      basalFertiliser: "DAP 50 kg per acre",
      manure: undefined,
      otherInputs: undefined,
    });
  });

  it("takes the field's crop on the add-field form", () => {
    const input = parseSowingForm(form({ sowingId: ID, sownOn: "2026-11-20" }), {
      today: TODAY,
      cropId: CROP,
    });
    expect(input?.cropId).toBe(CROP);
  });

  it("refuses a missing date, a future date and an over-long input", () => {
    const base = { sowingId: ID, cropId: CROP };
    expect(parseSowingForm(form({ ...base, variety: "HD 2967" }), { today: TODAY })).toBeNull();
    expect(
      parseSowingForm(form({ ...base, sownOn: "2026-12-04" }), { today: TODAY })
    ).not.toBeNull();
    expect(parseSowingForm(form({ ...base, sownOn: "2026-12-05" }), { today: TODAY })).toBeNull();
    expect(
      parseSowingForm(form({ ...base, sownOn: "2026-11-20", manure: "x".repeat(201) }), {
        today: TODAY,
      })
    ).toBeNull();
  });
});

describe("hasSowingDetails", () => {
  it("is false for an untouched section and true once anything is filled in", () => {
    expect(hasSowingDetails(form({ sowingId: ID, name: "Plot", sownOn: " " }))).toBe(false);
    expect(hasSowingDetails(form({ variety: "HD 2967" }))).toBe(true);
    expect(hasSowingDetails(form({ otherInputs: "Gypsum" }))).toBe(true);
  });
});

describe("readOptionalSowing", () => {
  const options = { today: TODAY, cropId: CROP };

  it("adds no sowing when the section was left empty", () => {
    expect(readOptionalSowing(form({ sowingId: ID }), options)).toEqual({ ok: true, input: null });
  });

  it("reads the sowing of the field's crop when filled in", () => {
    const result = readOptionalSowing(form({ sowingId: ID, sownOn: "2026-11-20" }), options);
    expect(result.ok && result.input?.cropId).toBe(CROP);
  });

  it("refuses a section filled in without a sowing date", () => {
    expect(readOptionalSowing(form({ sowingId: ID, variety: "HD 2967" }), options)).toEqual({
      ok: false,
    });
  });
});
