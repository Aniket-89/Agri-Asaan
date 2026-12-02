import { describe, expect, it } from "vitest";

import type { LngLat } from "@/lib/maps/boundary";

import type { Observation } from "./crop-health.service";
import { passChanges, zoneShares } from "./pass-summary";

// A 10 m square near Delhi, `offset` squares east of the first.
function square(offset: number, size = 0.00009): LngLat[] {
  const west = 77.2 + offset * 0.0001;
  return [
    [west, 28.6],
    [west + size, 28.6],
    [west + size, 28.6 + 0.00009],
    [west, 28.6 + 0.00009],
    [west, 28.6],
  ];
}

function pass(id: string, ndvi: number | null): Observation {
  return {
    id,
    observedAt: "2026-11-01T05:30:00Z",
    source: "sentinel-2-l2a",
    processingVersion: "s2c1-l2a-v3",
    cloudCoverPct: ndvi === null ? 90 : 5,
    quality: ndvi === null ? "cloudy" : "good",
    values: { ndvi, ndre: null, ndmi: null },
    rasterPath: null,
  };
}

describe("zoneShares", () => {
  it("splits the field by health zone", () => {
    const shares = zoneShares("ndvi", [
      { ring: square(0), value: 0.8 },
      { ring: square(1), value: 0.5 },
      { ring: square(2), value: 0.2 },
      { ring: square(3), value: null },
    ]);
    expect(shares?.good).toBeCloseTo(0.25, 3);
    expect(shares?.watch).toBeCloseTo(0.25, 3);
    expect(shares?.stressed).toBeCloseTo(0.25, 3);
    expect(shares?.hidden).toBeCloseTo(0.25, 3);
  });

  it("weights clipped edge pixels by their area", () => {
    const shares = zoneShares("ndvi", [
      { ring: square(0), value: 0.8 },
      { ring: square(1, 0.000045), value: 0.2 },
    ]);
    expect(shares?.good).toBeCloseTo(2 / 3, 2);
    expect(shares?.stressed).toBeCloseTo(1 / 3, 2);
  });

  it("is null without pixels", () => {
    expect(zoneShares("ndvi", [])).toBeNull();
  });
});

describe("passChanges", () => {
  it("compares each reading with the previous real one, skipping cloudy passes", () => {
    // Newest first.
    const changes = passChanges(
      [pass("d", 0.7), pass("c", null), pass("b", 0.5), pass("a", 0.6)],
      "ndvi"
    );
    expect(changes.get("a")).toEqual({ change: null, since: null });
    expect(changes.get("b")?.change).toBeCloseTo(-0.1, 9);
    expect(changes.get("b")?.since?.id).toBe("a");
    expect(changes.has("c")).toBe(false);
    expect(changes.get("d")?.change).toBeCloseTo(0.2, 9);
    expect(changes.get("d")?.since?.id).toBe("b");
  });
});
