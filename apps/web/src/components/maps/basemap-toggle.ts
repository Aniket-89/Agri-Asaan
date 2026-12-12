import type { Map as MapLibreMap } from "maplibre-gl";

import { SATELLITE_MAX_ZOOM, SATELLITE_TILE_URL } from "@/lib/maps/basemap";

const SOURCE_ID = "satellite";
const LAYER_ID = "satellite";

// The imagery is the base style's only content, so it goes under every
// layer already on the map. Pages add their own layers (pixel cells, field
// outlines) in "load" handlers, which MapLibre runs before this one-time
// handler; added on top, the imagery would hide them.
function addSatelliteLayer(map: MapLibreMap, url: string, visible: boolean) {
  if (map.getSource(SOURCE_ID)) {
    return;
  }
  const bottomLayer = map.getStyle().layers[0]?.id;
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
    bottomLayer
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
