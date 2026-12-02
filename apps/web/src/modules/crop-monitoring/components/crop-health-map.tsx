"use client";

import "maplibre-gl/dist/maplibre-gl.css";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Map as MapLibreMap } from "maplibre-gl";

import { addBasemapToggle, type BasemapLabels } from "@/components/maps/basemap-toggle";
import { loadMapLibre } from "@/components/maps/load-maplibre";
import { MAP_STYLE_URL, pinBounds, widenBounds, type GeoPolygon } from "@/lib/maps/geo";

export type ColoredCell = { ring: [number, number][]; color: string };

// The field's index map laid over satellite imagery (or the street map), so the farmer can see
// which part of the field is weaker. Until the map is ready, and on phones
// where it cannot load, the server-drawn SVG (`fallback`) shows instead.
// The map is the main item of the field page, so it is tall; its top-left
// corner is kept free for `overlay` (the current weather), and the map's
// own controls sit along the bottom.
export function CropHealthMap({
  boundary,
  cells,
  pin,
  label,
  basemapLabels,
  fallback,
  overlay,
}: {
  boundary: GeoPolygon;
  cells: ColoredCell[];
  pin: { latitude: number; longitude: number };
  label: string;
  basemapLabels: BasemapLabels;
  fallback: ReactNode;
  overlay?: ReactNode;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const dataKey = JSON.stringify({ boundary, cells, pin });
  const { satellite, streets } = basemapLabels;

  useEffect(() => {
    const element = container.current;
    const {
      boundary: shape,
      cells: grid,
      pin: point,
    } = JSON.parse(dataKey) as {
      boundary: GeoPolygon;
      cells: ColoredCell[];
      pin: { latitude: number; longitude: number };
    };
    const tight = pinBounds([{ id: "field", label: "", ...point, boundary: shape }]);
    // The field fills about 60% of the map, so each 10 m pixel is large
    // enough to read on a phone, with a strip of surroundings.
    const bounds = tight && widenBounds(tight, 1.3);
    if (!element || !bounds) {
      return;
    }
    let map: MapLibreMap | undefined;
    let cancelled = false;

    async function start() {
      try {
        const maplibre = await loadMapLibre();
        if (cancelled || !element || !bounds) {
          return;
        }
        map = new maplibre.Map({
          container: element,
          style: MAP_STYLE_URL,
          bounds,
          fitBoundsOptions: { padding: 16, maxZoom: 18 },
          attributionControl: { compact: true },
          cooperativeGestures: true,
        });
        map.addControl(new maplibre.NavigationControl({ showCompass: false }), "bottom-right");
        addBasemapToggle(map, "satellite", { satellite, streets }, "bottom-left");
        const loadedMap = map;
        loadedMap.on("load", () => {
          loadedMap.addSource("index-cells", {
            type: "geojson",
            data: {
              type: "FeatureCollection",
              features: grid.map((cell) => ({
                type: "Feature",
                properties: { color: cell.color },
                geometry: { type: "Polygon", coordinates: [cell.ring] },
              })),
            },
          });
          loadedMap.addSource("field-outline", {
            type: "geojson",
            data: { type: "Feature", properties: {}, geometry: shape },
          });
          // Cells are squares; the outline masks their ragged edge visually.
          loadedMap.addLayer({
            id: "index-cells",
            type: "fill",
            source: "index-cells",
            paint: {
              "fill-color": ["get", "color"],
              "fill-opacity": 1,
              "fill-antialias": false,
            },
          });
          loadedMap.addLayer({
            id: "field-outline",
            type: "line",
            source: "field-outline",
            paint: { "line-color": "#17251b", "line-width": 2.5 },
          });
          setReady(true);
        });
      } catch {
        // No WebGL: the SVG fallback stays.
      }
    }

    void start();
    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [dataKey, satellite, streets]);

  return (
    <div className="relative overflow-hidden rounded-[14px] border-4 border-surface bg-field shadow-soft">
      <div
        ref={container}
        role="region"
        aria-label={label}
        className={`h-[60vh] max-h-[560px] min-h-80 w-full lg:h-[560px] ${ready ? "" : "invisible"}`}
      />
      {ready ? null : (
        <div className="absolute inset-0 flex items-center justify-center bg-field p-6">
          <div className="w-full max-w-72">{fallback}</div>
        </div>
      )}
      {overlay ? (
        <div className="absolute top-3 left-3 z-10 max-w-[calc(100%-1.5rem)]">{overlay}</div>
      ) : null}
    </div>
  );
}
