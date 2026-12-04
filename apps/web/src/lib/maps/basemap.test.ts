import { describe, expect, it } from "vitest";

import { satelliteTileUrl } from "./basemap";

describe("satelliteTileUrl", () => {
  it("uses Esri's keyed basemap service when a key is set", () => {
    const url = satelliteTileUrl(" key with/odd+chars ")!;
    expect(url.startsWith("https://ibasemaps-api.arcgis.com/")).toBe(true);
    expect(url).toContain("World_Imagery/MapServer/tile/{z}/{y}/{x}");
    expect(url.endsWith("?token=key%20with%2Fodd%2Bchars")).toBe(true);
  });

  it("uses the public address when no key is configured", () => {
    expect(satelliteTileUrl(undefined)).toBe(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
    );
    expect(satelliteTileUrl("  ")).toContain("server.arcgisonline.com");
  });

  it("offers public imagery in production without a key", () => {
    expect(satelliteTileUrl(undefined)).toContain("World_Imagery/MapServer/tile");
    expect(satelliteTileUrl("")).toContain("server.arcgisonline.com");
  });
});
