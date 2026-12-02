import type { IControl, Map as MapLibreMap } from "maplibre-gl";

import {
  SATELLITE_ATTRIBUTION,
  SATELLITE_MAX_ZOOM,
  SATELLITE_TILE_URL,
  type Basemap,
} from "@/lib/maps/basemap";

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
    attribution: SATELLITE_ATTRIBUTION,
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

// Esri requires "Powered by Esri" to stay visible over its imagery (ADR
// 0027), even with the full credits folded away. A small label, shown only
// while the satellite view is on.
class EsriCredit implements IControl {
  private container: HTMLDivElement | undefined;

  onAdd(): HTMLElement {
    const container = document.createElement("div");
    container.className = "maplibregl-ctrl";
    container.textContent = "Powered by Esri";
    Object.assign(container.style, {
      font: "10px/1.4 system-ui, sans-serif",
      color: "#1f2937",
      background: "rgba(255, 255, 255, 0.75)",
      padding: "0 4px",
      borderRadius: "3px",
    });
    this.container = container;
    return container;
  }

  show(visible: boolean) {
    if (this.container) {
      this.container.style.display = visible ? "" : "none";
    }
  }

  onRemove(): void {
    this.container?.remove();
  }
}

class BasemapToggle implements IControl {
  private container: HTMLDivElement | undefined;

  constructor(
    private readonly url: string,
    private current: Basemap,
    private readonly labels: BasemapLabels,
    private readonly credit: EsriCredit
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
      this.credit.show(this.current === "satellite");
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

// MapLibre opens the compact credits box on small screens until the first
// drag, and on a phone it covers much of the map. Start it folded behind
// its (i) button instead; one tap opens it.
export function foldAttribution(map: MapLibreMap) {
  const fold = () =>
    map
      .getContainer()
      .querySelector(".maplibregl-ctrl-attrib.maplibregl-compact-show")
      ?.classList.remove("maplibregl-compact-show");
  map.once("load", fold);
  map.once("idle", fold);
}

// Adds the Map/Satellite switch, or nothing when no imagery is configured,
// and folds the credits away. The switch sits top left unless a map keeps
// that corner for something else (the field page's weather strip).
export function addBasemapToggle(
  map: MapLibreMap,
  initial: Basemap,
  labels: BasemapLabels,
  position: "top-left" | "bottom-left" = "top-left"
) {
  foldAttribution(map);
  if (!SATELLITE_TILE_URL) {
    return;
  }
  const credit = new EsriCredit();
  map.addControl(credit, "bottom-left");
  map.addControl(new BasemapToggle(SATELLITE_TILE_URL, initial, labels, credit), position);
}
