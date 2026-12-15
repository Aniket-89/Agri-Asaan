import { describe, expect, it } from "vitest";

import type { LngLat } from "./boundary";
import { stillMap } from "./still-map";

// About 99 m x 111 m, fake.
const ring: LngLat[] = [
  [77.5995, 27.4995],
  [77.6005, 27.4995],
  [77.6005, 27.5005],
  [77.5995, 27.5005],
];
const box = { width: 400, height: 320 };
const url = "https://tiles.test/{z}/{y}/{x}";

describe("stillMap", () => {
  it("centres the field and keeps it within its share of the box", () => {
    const { project } = stillMap(ring, url, { ...box, fill: 0.5, middle: 0.4 });
    const [x, y] = project([77.6, 27.5]);
    expect(x).toBeCloseTo(200, 0);
    expect(y).toBeCloseTo(128, 0);
    const [west, south] = project(ring[0]);
    const [east, north] = project(ring[2]);
    expect(south - north).toBeCloseTo(160, 0);
    expect(east - west).toBeLessThanOrEqual(200);
    expect(east).toBeGreaterThan(west);
  });

  it("covers the whole box with tiles that meet edge to edge", () => {
    const { tiles } = stillMap(ring, url, box);
    expect(Math.min(...tiles.map((tile) => tile.x))).toBeLessThanOrEqual(0);
    expect(Math.min(...tiles.map((tile) => tile.y))).toBeLessThanOrEqual(0);
    expect(Math.max(...tiles.map((tile) => tile.x + tile.size))).toBeGreaterThanOrEqual(400);
    expect(Math.max(...tiles.map((tile) => tile.y + tile.size))).toBeGreaterThanOrEqual(320);
    expect(tiles.length).toBeLessThanOrEqual(12);
    expect(tiles[1].x - tiles[0].x).toBeCloseTo(tiles[0].size, 1);
  });

  it("asks for the tile the field is on, never past the deepest imagery", () => {
    const tiny = ring.map(([lng, lat]): LngLat => [
      77.6 + (lng - 77.6) / 50,
      27.5 + (lat - 27.5) / 50,
    ]);
    const { tiles } = stillMap(tiny, url, box);
    // Standard slippy-map numbers for 77.6 E, 27.5 N at zoom 18.
    expect(tiles.map((tile) => tile.url)).toContain("https://tiles.test/18/110230/187578");
  });
});
