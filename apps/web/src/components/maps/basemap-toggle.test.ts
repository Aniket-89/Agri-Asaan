import type { Map as MapLibreMap } from "maplibre-gl";
import { describe, expect, it } from "vitest";

import { addSatelliteBasemap } from "./basemap-toggle";

// Just enough of a MapLibre map to record where layers are inserted.
function fakeMap(pageLayers: string[]) {
  const layers = [...pageLayers];
  const map = {
    isStyleLoaded: () => true,
    getSource: () => undefined,
    addSource: () => map,
    getStyle: () => ({ layers: layers.map((id) => ({ id, type: "fill" })) }),
    addLayer: (layer: { id: string }, beforeId?: string) => {
      layers.splice(beforeId ? layers.indexOf(beforeId) : layers.length, 0, layer.id);
      return map;
    },
  };
  return { map: map as unknown as MapLibreMap, layers };
}

describe("addSatelliteBasemap", () => {
  // MapLibre runs a page's own "load" handlers before one-time ones, so the
  // page's cells and outline can already be on the map.
  it("puts the imagery under layers the page added first", () => {
    const { map, layers } = fakeMap(["index-cells", "field-outline"]);
    addSatelliteBasemap(map);
    expect(layers).toEqual(["satellite", "index-cells", "field-outline"]);
  });

  it("adds the imagery to an empty map", () => {
    const { map, layers } = fakeMap([]);
    addSatelliteBasemap(map);
    expect(layers).toEqual(["satellite"]);
  });
});
