import type { Map as MapLibreMap } from "maplibre-gl";

import { SATELLITE_MAX_ZOOM, SATELLITE_TILE_URL } from "@/lib/maps/basemap";

const SOURCE_ID = "satellite";
const LAYER_ID = "satellite";

// The imagery sits under the street map's labels, so place and road names
// stay readable on top of it, and under every layer the page adds itself.
function addSatelliteLayer(map: MapLibreMap, url: string, visible: boolean) {
  if (map.getSource(SOURCE_ID)) {
    return;
  }
  const firstLabel = map.getStyle().layers.find((layer) => layer.type === "symbol")?.id;
  map.addSource(SOURCE_ID, {
    type: "raster",
    tiles: [url],
    tileSize: 256,
    maxzoom: SATELLITE_MAX_ZOOM,
  });
  map.addLayer(
    {
      id: LAYER_ID,
      type: "raster",
      source: SOURCE_ID,
      layout: { visibility: visible ? "visible" : "none" },
    },
    firstLabel
  );
}

// Adds the satellite layer and keeps it as the only map view.
// No source credits are shown on maps (owner's decision, ADR 0034).
export function addSatelliteBasemap(map: MapLibreMap) {
  const add = () => addSatelliteLayer(map, SATELLITE_TILE_URL, true);
  if (map.isStyleLoaded()) {
    add();
  } else {
    map.once("load", add);
  }
}
