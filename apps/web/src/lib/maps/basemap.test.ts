import { describe, expect, it } from "vitest";

import { satelliteTileUrl } from "./basemap";

describe("satelliteTileUrl", () => {
  it("uses Esri's keyed basemap service when a key is set", () => {
    const url = satelliteTileUrl(" key with/odd+chars ", false)!;
    expect(url.startsWith("https://ibasemaps-api.arcgis.com/")).toBe(true);
    expect(url).toContain("World_Imagery/MapServer/tile/{z}/{y}/{x}");
    expect(url.endsWith("?token=key%20with%2Fodd%2Bchars")).toBe(true);
  });

  it("uses the public address only in local development", () => {
    expect(satelliteTileUrl(undefined, true)).toBe(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
    );
    expect(satelliteTileUrl("  ", true)).toContain("server.arcgisonline.com");
  });

  it("offers no imagery in production without a key", () => {
    expect(satelliteTileUrl(undefined, false)).toBeNull();
    expect(satelliteTileUrl("", false)).toBeNull();
  });
});
