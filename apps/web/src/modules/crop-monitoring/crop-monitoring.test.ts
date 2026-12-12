import { describe, expect, it } from "vitest";

import type { GeoPolygon } from "@/lib/maps/geo";

import { isCurrentBoundary } from "./crop-health.service";
import { ageInDays, CLOUD_COLOR, healthStatus, indexColor } from "./indices";
import { cellsFor, parsePixelFile, photoCells } from "./pixel-file";
import { svgPath, svgProjector } from "./svg-projection";

const field: GeoPolygon = {
  type: "Polygon",
  coordinates: [
    [
      [77.5995, 27.4995],
      [77.6005, 27.4995],
      [77.6005, 27.5005],
      [77.5995, 27.5005],
      [77.5995, 27.4995],
    ],
  ],
};

describe("healthStatus", () => {
  it("reads each index against its own thresholds", () => {
    expect(healthStatus("ndvi", 0.72)).toBe("good");
    expect(healthStatus("ndvi", 0.6)).toBe("good");
    expect(healthStatus("ndvi", 0.5)).toBe("watch");
    expect(healthStatus("ndvi", 0.3)).toBe("stressed");
    // The same value means more for the red-edge and moisture indices.
    expect(healthStatus("ndre", 0.4)).toBe("good");
    expect(healthStatus("ndmi", 0.15)).toBe("watch");
    expect(healthStatus("ndmi", 0.05)).toBe("stressed");
  });
});

describe("isCurrentBoundary", () => {
  it("keeps readings cut to the field's current boundary", () => {
    // PostgREST may format the same instant differently.
    expect(
      isCurrentBoundary("2026-12-02T07:51:44.123+00:00", "2026-12-02T13:21:44.123+05:30")
    ).toBe(true);
  });

  it("drops readings of an earlier boundary, or with none recorded", () => {
    expect(isCurrentBoundary("2026-11-20T05:30:00+00:00", "2026-12-02T07:51:44+00:00")).toBe(false);
    expect(isCurrentBoundary(null, "2026-12-02T07:51:44+00:00")).toBe(false);
    expect(isCurrentBoundary("2026-12-02T07:51:44+00:00", null)).toBe(false);
  });
});

describe("indexColor", () => {
  it("steps NDVI colours by class, from brown to dark green", () => {
    expect(indexColor("ndvi", -0.5)).toBe("#7a3b10");
    expect(indexColor("ndvi", 0.05)).toBe("#7a3b10");
    expect(indexColor("ndvi", 0.36)).toBe("#fbe83f");
    expect(indexColor("ndvi", 0.5)).toBe("#8fcb2a");
    expect(indexColor("ndvi", 0.71)).toBe("#227716");
    expect(indexColor("ndvi", 1)).toBe("#0b4f0e");
  });

  it("keeps one colour within a class and changes it at the boundary", () => {
    expect(indexColor("ndvi", 0.51)).toBe(indexColor("ndvi", 0.549));
    expect(indexColor("ndvi", 0.549)).not.toBe(indexColor("ndvi", 0.55));
  });

  it("shows pixels without a value as cloud grey", () => {
    expect(indexColor("ndvi", null)).toBe(CLOUD_COLOR);
  });

  it("blends NDRE between stops and holds the ends beyond the limits", () => {
    expect(indexColor("ndre", 0.05)).toBe("#c51b7d");
    expect(indexColor("ndre", -0.3)).toBe("#c51b7d");
    expect(indexColor("ndre", 0.6)).toBe("#4d9221");
    expect(indexColor("ndre", 0.325)).toBe("#fde0ef");
    expect(indexColor("ndre", 0.3)).not.toBe(indexColor("ndre", 0.31));
  });
});

describe("ageInDays", () => {
  const now = new Date("2026-11-27T12:00:00Z");
  it("counts whole days and never goes negative", () => {
    expect(ageInDays("2026-11-27T05:30:00Z", now)).toBe(0);
    expect(ageInDays("2026-11-22T05:30:00Z", now)).toBe(5);
    expect(ageInDays("2026-11-28T05:30:00Z", now)).toBe(0);
  });
});

describe("parsePixelFile and cellsFor", () => {
  const file = {
    version: 1,
    observedAt: "2026-11-20T05:30:00+00:00",
    cells: [
      {
        ring: [
          [77.5995, 27.4995],
          [77.5996, 27.4995],
          [77.5996, 27.4996],
          [77.5995, 27.4995],
        ],
        ndvi: 0.61,
        ndre: 0.38,
        ndmi: 0.2,
      },
      {
        ring: [
          [77.5996, 27.4995],
          [77.5997, 27.4995],
          [77.5997, 27.4996],
          [77.5996, 27.4995],
        ],
        ndvi: null,
        ndre: null,
        ndmi: null,
      },
    ],
  };

  it("reads the worker's pixel file", () => {
    const cells = parsePixelFile(file);
    expect(cells).toHaveLength(2);
    expect(cellsFor("ndre", cells!)).toEqual([
      { ring: file.cells[0].ring, value: 0.38 },
      { ring: file.cells[1].ring, value: null },
    ]);
  });

  it("reads version 2 files with the newer indices and a colour", () => {
    const cells = parsePixelFile({
      ...file,
      version: 2,
      cells: [
        {
          ...file.cells[0],
          evi2: 0.5,
          msavi2: 0.48,
          gndvi: 0.6,
          cire: 2.4,
          ndwi: -0.5,
          nbr: 0.4,
          rgb: [90, 120, 80],
        },
        {
          ...file.cells[1],
          evi2: null,
          msavi2: null,
          gndvi: null,
          cire: null,
          ndwi: null,
          nbr: null,
          rgb: [250, 250, 250],
        },
      ],
    });
    expect(cellsFor("cire", cells!).map((cell) => cell.value)).toEqual([2.4, null]);
    // The photo keeps clouded pixels: the cloud is what the satellite saw.
    expect(photoCells(cells!).map((cell) => cell.color)).toEqual([
      "rgb(90 120 80)",
      "rgb(250 250 250)",
    ]);
  });

  it("fills in the newer indices as missing for version 1 files", () => {
    const cells = parsePixelFile(file)!;
    expect(cellsFor("evi2", cells).every((cell) => cell.value === null)).toBe(true);
    expect(cells[0].rgb).toBeNull();
  });

  it("rejects files of another version or with out-of-range values", () => {
    expect(parsePixelFile({ ...file, version: 3 })).toBeNull();
    expect(
      parsePixelFile({ ...file, version: 2, cells: [{ ...file.cells[0], rgb: [300, 0, 0] }] })
    ).toBeNull();
    expect(parsePixelFile({ ...file, cells: [{ ...file.cells[0], ndvi: 3 }] })).toBeNull();
    expect(parsePixelFile("not json")).toBeNull();
  });
});

describe("svgProjector", () => {
  it("fits the field into the box, north up", () => {
    const project = svgProjector(field, 100, 100, 0);
    const [westX, northY] = project([77.5995, 27.5005]);
    const [eastX, southY] = project([77.6005, 27.4995]);
    expect(northY).toBeLessThan(southY);
    expect(westX).toBeLessThan(eastX);
    for (const value of [westX, northY, eastX, southY]) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(100);
    }
  });

  it("draws a closed path", () => {
    const path = svgPath(field.coordinates[0], svgProjector(field, 100, 100));
    expect(path.startsWith("M")).toBe(true);
    expect(path.endsWith("Z")).toBe(true);
  });
});
