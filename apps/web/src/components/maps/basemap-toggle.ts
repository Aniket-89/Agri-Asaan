import type { IControl, Map as MapLibreMap } from "maplibre-gl";

import { SATELLITE_MAX_ZOOM, SATELLITE_TILE_URL, type Basemap } from "@/lib/maps/basemap";

export type BasemapLabels = { satellite: string; streets: string };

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

class BasemapToggle implements IControl {
  private container: HTMLDivElement | undefined;

  constructor(
    private readonly url: string,
    private current: Basemap,
    private readonly labels: BasemapLabels
  ) {}

  onAdd(map: MapLibreMap): HTMLElement {
    const container = document.createElement("div");
    container.className = "maplibregl-ctrl maplibregl-ctrl-group";
    const button = document.createElement("button");
    button.type = "button";
    button.style.width = "auto";
    button.style.padding = "0 10px";
    button.style.fontWeight = "600";
    // The button names the view it switches to.
    const render = () => {
      button.textContent =
        this.current === "satellite" ? this.labels.streets : this.labels.satellite;
    };
    render();
    button.addEventListener("click", () => {
      this.current = this.current === "satellite" ? "streets" : "satellite";
      if (map.getLayer(LAYER_ID)) {
        map.setLayoutProperty(
          LAYER_ID,
          "visibility",
          this.current === "satellite" ? "visible" : "none"
        );
      }
      render();
    });
    container.append(button);
    this.container = container;

    const add = () => addSatelliteLayer(map, this.url, this.current === "satellite");
    if (map.isStyleLoaded()) {
      add();
    } else {
      map.once("load", add);
    }
    return container;
  }

  onRemove(): void {
    this.container?.remove();
  }
}

// Adds the Map/Satellite switch, or nothing when no imagery is configured.
// No source credits are shown on maps (owner's decision, ADR 0034). The switch sits top left unless a map keeps
// that corner for something else (the field page's weather strip).
export function addBasemapToggle(
  map: MapLibreMap,
  initial: Basemap,
  labels: BasemapLabels,
  position: "top-left" | "bottom-left" = "top-left"
) {
  if (!SATELLITE_TILE_URL) {
    return;
  }
  map.addControl(new BasemapToggle(SATELLITE_TILE_URL, initial, labels), position);
}
