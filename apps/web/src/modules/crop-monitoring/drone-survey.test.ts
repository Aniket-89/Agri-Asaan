import { describe, expect, it } from "vitest";

import {
  colorize,
  computeIndex,
  findHotspots,
  insideMask,
  pixelSizeMetres,
  presetForBands,
  squareAroundPin,
  summarize,
} from "./drone-survey";

const MICASENSE = presetForBands(5)!;

describe("presetForBands", () => {
  it("matches five- and four-band cameras", () => {
    expect(presetForBands(5)?.id).toBe("micasense");
    expect(presetForBands(4)?.id).toBe("sequoia");
    expect(presetForBands(3)).toBeNull();
  });
});

describe("computeIndex", () => {
  // Blue, Green, Red, Red edge, NIR for two pixels: healthy, then no data.
  const bands = [
    [300, 0],
    [750, 0],
    [400, 0],
    [2600, 0],
    [4600, 0],
  ];

  it("computes NDVI from red and NIR", () => {
    const ndvi = computeIndex("ndvi", bands, MICASENSE);
    expect(ndvi[0]).toBeCloseTo((4600 - 400) / (4600 + 400), 5);
    expect(Number.isNaN(ndvi[1])).toBe(true);
  });

  it("computes NDRE from red edge and NIR", () => {
    expect(computeIndex("ndre", bands, MICASENSE)[0]).toBeCloseTo((4600 - 2600) / (4600 + 2600), 5);
  });
});

describe("insideMask", () => {
  it("marks the pixels whose centres fall inside the field", () => {
    // An L-shaped field over a 2 x 2 image (north up): the north-east
    // quarter is cut out.
    const ring: [number, number][] = [
      [0, 0],
      [1, 0],
      [1, 0.5],
      [0.5, 0.5],
      [0.5, 1],
      [0, 1],
      [0, 0],
    ];
    expect([...insideMask(ring, 2, 2)]).toEqual([1, 0, 1, 1]);
  });
});

describe("summarize", () => {
  it("shares field pixels by zone and ignores pixels outside", () => {
    const values = Float32Array.from([0.8, 0.5, 0.2, Number.NaN, 0.9]);
    const mask = Uint8Array.from([1, 1, 1, 1, 0]);
    const summary = summarize("ndvi", values, mask);
    expect(summary.shares).toEqual({ good: 0.25, watch: 0.25, stressed: 0.25, hidden: 0.25 });
    expect(summary.mean).toBeCloseTo(0.5, 5);
  });
});

describe("findHotspots", () => {
  it("finds a weak corner and says where it is", () => {
    // 4 x 4, all healthy except the top-right 2 x 2 block.
    const values = new Float32Array(16).fill(0.8);
    for (const index of [2, 3, 6, 7]) {
      values[index] = 0.2;
    }
    const hotspots = findHotspots("ndvi", values, new Uint8Array(16).fill(1), 4, 4, { grid: 2 });
    expect(hotspots).toHaveLength(1);
    expect(hotspots[0].direction).toBe("ne");
    expect(hotspots[0].mean).toBeCloseTo(0.2, 5);
    expect(hotspots[0].share).toBeCloseTo(0.25, 5);
  });

  it("finds nothing in a healthy field", () => {
    expect(
      findHotspots("ndvi", new Float32Array(16).fill(0.8), new Uint8Array(16).fill(1), 4, 4)
    ).toEqual([]);
  });
});

describe("colorize", () => {
  it("is clear outside the field and opaque inside", () => {
    const rgba = colorize("ndvi", Float32Array.from([0.8, 0.8]), Uint8Array.from([1, 0]));
    expect(rgba[3]).toBe(255);
    expect(rgba[7]).toBe(0);
  });
});

describe("pixelSizeMetres", () => {
  it("converts degrees and keeps metres", () => {
    expect(pixelSizeMetres(0.000003, 0)).toBeCloseTo(0.334, 2);
    expect(pixelSizeMetres(0.05, 28)).toBe(0.05);
  });
});

describe("squareAroundPin", () => {
  it("is a closed square of the field's area centred on the pin", async () => {
    const { ringAreaAcres } = await import("@/lib/maps/boundary");
    const ring = squareAroundPin(28.6, 77.2, 3.5).coordinates[0];
    expect(ring).toHaveLength(5);
    expect(ring[0]).toEqual(ring[4]);
    expect(ringAreaAcres(ring)).toBeCloseTo(3.5, 1);
    expect((ring[0][1] + ring[2][1]) / 2).toBeCloseTo(28.6, 9);
    expect((ring[0][0] + ring[2][0]) / 2).toBeCloseTo(77.2, 9);
  });
});
