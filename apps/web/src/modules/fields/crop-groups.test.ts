import { describe, expect, it } from "vitest";

import { groupCrops } from "./crop-groups";

describe("groupCrops", () => {
  it("groups in category order, keeping each group's crop order", () => {
    expect(
      groupCrops([
        { id: "1", name: "Mustard", category: "oilseed" },
        { id: "2", name: "Wheat", category: "cereal" },
        { id: "3", name: "Soybean", category: "oilseed" },
        { id: "4", name: "Paddy", category: "cereal" },
      ])
    ).toEqual([
      {
        category: "cereal",
        crops: [
          { id: "2", name: "Wheat" },
          { id: "4", name: "Paddy" },
        ],
      },
      {
        category: "oilseed",
        crops: [
          { id: "1", name: "Mustard" },
          { id: "3", name: "Soybean" },
        ],
      },
    ]);
  });

  it("files an unknown category under other", () => {
    expect(groupCrops([{ id: "1", name: "Saffron", category: "exotic" }])).toEqual([
      { category: "other", crops: [{ id: "1", name: "Saffron" }] },
    ]);
  });

  it("returns no groups for no crops", () => {
    expect(groupCrops([])).toEqual([]);
  });
});
