import { describe, expect, it, vi } from "vitest";

import { listPlaces, listTehsils } from "./places.service";

function districtsClient(rows: unknown[], error: unknown = null) {
  return {
    from: () => ({ select: () => ({ order: () => Promise.resolve({ data: rows, error }) }) }),
  };
}

describe("listPlaces", () => {
  it("orders districts by state, then name", async () => {
    const client = districtsClient([
      { code: 2, name: "Agra", state: { name: "Uttar Pradesh" } },
      { code: 552, name: "South Goa", state: { name: "Goa" } },
      { code: 551, name: "North Goa", state: { name: "Goa" } },
    ]);
    const places = await listPlaces(client as never);
    expect(places.districts.map((district) => district.name)).toEqual([
      "North Goa",
      "South Goa",
      "Agra",
    ]);
  });

  it("refuses a list cut off at the API's row limit", async () => {
    const rows = Array.from({ length: 1000 }, (_, i) => ({
      code: i,
      name: `D${i}`,
      state: { name: "S" },
    }));
    await expect(listPlaces(districtsClient(rows) as never)).rejects.toThrow();
  });

  it("fails loudly when the database fails", async () => {
    await expect(listPlaces(districtsClient([], { message: "down" }) as never)).rejects.toThrow();
  });
});

describe("listTehsils", () => {
  it("reads only the chosen district's tehsils", async () => {
    const eq = vi.fn(() => ({
      order: () => Promise.resolve({ data: [{ code: 5, name: "Ponda" }], error: null }),
    }));
    const client = { from: () => ({ select: () => ({ eq }) }) };
    expect(await listTehsils(client as never, 552)).toEqual([{ code: 5, name: "Ponda" }]);
    expect(eq).toHaveBeenCalledWith("district_code", 552);
  });
});
