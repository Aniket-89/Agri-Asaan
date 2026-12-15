import { describe, expect, it } from "vitest";

import type { LngLat } from "@/lib/maps/boundary";

import type { Observation } from "./crop-health.service";
import type { PixelCell } from "./pixel-file";
import {
  cropStage,
  cropWatch,
  DROP_ALERT,
  fieldCounts,
  passChanges,
  vigourDrop,
  WEAK_COLOR,
  weakPatches,
  zoneShares,
} from "./pass-summary";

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

function pass(id: string, ndvi: number | null, observedAt = "2026-11-01T05:30:00Z"): Observation {
  return {
    id,
    observedAt,
    source: "sentinel-2-l2a",
    processingVersion: "s2c1-l2a-v3",
    cloudCoverPct: ndvi === null ? 90 : 5,
    quality: ndvi === null ? "cloudy" : "good",
    values: {
      ndvi,
      ndre: null,
      ndmi: null,
      evi2: null,
      msavi2: null,
      gndvi: null,
      cire: null,
      ndwi: null,
      nbr: null,
    },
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

function pixel(offset: number, ndvi: number | null): PixelCell {
  return {
    ring: square(offset),
    ndvi,
    ndre: null,
    ndmi: null,
    evi2: null,
    msavi2: null,
    gndvi: null,
    cire: null,
    ndwi: null,
    nbr: null,
    rgb: null,
  };
}

describe("weakPatches", () => {
  it("marks pixels clearly below the field's own median", () => {
    const result = weakPatches([
      pixel(0, 0.7),
      pixel(1, 0.72),
      pixel(2, 0.68),
      pixel(3, 0.5), // more than 0.1 under the median (0.69)
      pixel(4, null),
    ]);
    expect(result).not.toBeNull();
    expect(result!.share).toBeCloseTo(0.25, 2);
    expect(result!.cells[3].color).toBe(WEAK_COLOR);
    expect(result!.cells[0].color).not.toBe(WEAK_COLOR);
    // A hidden pixel keeps no colour, so the map draws it as cloud.
    expect(result!.cells[4]).toEqual({ ring: square(4), value: null });
  });

  it("finds nothing in an even field, whatever its level", () => {
    const result = weakPatches([pixel(0, 0.3), pixel(1, 0.31), pixel(2, 0.29), pixel(3, 0.3)]);
    expect(result!.share).toBe(0);
  });

  it("needs a few visible pixels", () => {
    expect(weakPatches([pixel(0, 0.7), pixel(1, 0.4), pixel(2, null)])).toBeNull();
  });
});

describe("vigourDrop", () => {
  it("flags a sharp fall since the previous clear pass", () => {
    const drop = vigourDrop([
      pass("new", 0.5, "2026-11-20T05:30:00Z"),
      pass("cloudy", null, "2026-11-15T05:30:00Z"),
      pass("old", 0.62, "2026-11-10T05:30:00Z"),
    ]);
    expect(drop?.since.id).toBe("old");
    expect(drop?.drop).toBeCloseTo(0.12, 5);
  });

  it("ignores small falls, rises and long gaps", () => {
    expect(
      vigourDrop([
        pass("new", 0.6 - DROP_ALERT / 2, "2026-11-20T05:30:00Z"),
        pass("old", 0.6, "2026-11-10T05:30:00Z"),
      ])
    ).toBeNull();
    expect(
      vigourDrop([
        pass("new", 0.7, "2026-11-20T05:30:00Z"),
        pass("old", 0.6, "2026-11-10T05:30:00Z"),
      ])
    ).toBeNull();
    expect(
      vigourDrop([
        pass("new", 0.3, "2026-11-20T05:30:00Z"),
        pass("old", 0.6, "2026-09-01T05:30:00Z"),
      ])
    ).toBeNull();
    expect(vigourDrop([pass("only", 0.3)])).toBeNull();
  });
});

describe("cropStage", () => {
  const now = new Date("2026-12-12T06:30:00Z");

  it("counts days since sowing in India and reads the NDVI trend", () => {
    const stage = cropStage(
      [
        pass("new", 0.6, "2026-12-10T05:30:00Z"),
        pass("recent", 0.58, "2026-12-05T05:30:00Z"),
        pass("older", 0.45, "2026-11-30T05:30:00Z"),
      ],
      "2026-11-01",
      now
    );
    // Compared with the pass at least 8 days older (30 Nov), not 5 Dec.
    expect(stage).toEqual({ daysSinceSowing: 41, trend: "rising" });
  });

  it("reads steady and falling crops", () => {
    const passes = (latest: number) => [
      pass("new", latest, "2026-12-10T05:30:00Z"),
      pass("old", 0.6, "2026-11-30T05:30:00Z"),
    ];
    expect(cropStage(passes(0.61), null, now).trend).toBe("steady");
    expect(cropStage(passes(0.4), null, now).trend).toBe("falling");
  });

  it("leaves out an old sowing, a future one, and a trend it cannot read", () => {
    expect(cropStage([pass("new", 0.6)], "2025-12-01", now)).toEqual({
      daysSinceSowing: null,
      trend: null,
    });
    expect(cropStage([], "2026-12-20", now).daysSinceSowing).toBeNull();
  });
});

describe("cropWatch", () => {
  it("ranks drops first, then low readings, and leaves out healthy fields", () => {
    const newer = "2026-11-06T05:30:00Z";
    const watched = cropWatch(
      new Map([
        ["healthy", [pass("a", 0.7)]],
        ["look", [pass("b", 0.5)]],
        ["low", [pass("c", 0.3)]],
        ["lowest", [pass("d", 0.2)]],
        // Still a healthy reading, but it fell sharply.
        ["fell", [pass("e", 0.65, newer), pass("f", 0.8)]],
        ["cloudy", [pass("g", null)]],
      ])
    );
    expect(watched.map((entry) => [entry.fieldId, entry.reason])).toEqual([
      ["fell", "dropped"],
      ["lowest", "stressed"],
      ["low", "stressed"],
      ["look", "watch"],
    ]);
    expect(watched[0].drop?.drop).toBeCloseTo(0.15);
    expect(watched[1].drop).toBeNull();
  });

  it("counts fields so that they agree with the list", () => {
    const newer = "2026-11-06T05:30:00Z";
    const passes = new Map([
      ["healthy", [pass("a", 0.7)]],
      ["look", [pass("b", 0.5)]],
      ["low", [pass("c", 0.3)]],
      ["fell", [pass("d", 0.65, newer), pass("e", 0.8)]],
      // Fell sharply and is now low: stressed, not just worth a look.
      ["crashed", [pass("f", 0.3, newer), pass("g", 0.8)]],
    ]);
    expect(fieldCounts(passes.size, cropWatch(passes))).toEqual({ good: 1, look: 2, stressed: 2 });
  });
});
