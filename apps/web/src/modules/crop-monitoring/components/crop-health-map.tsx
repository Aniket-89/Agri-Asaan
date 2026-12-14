"use client";

import "maplibre-gl/dist/maplibre-gl.css";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Map as MapLibreMap } from "maplibre-gl";

import { addSatelliteBasemap } from "@/components/maps/basemap-toggle";
import { loadMapLibre } from "@/components/maps/load-maplibre";
import { SATELLITE_MAP_STYLE, pinBounds, widenBounds, type GeoPolygon } from "@/lib/maps/geo";

// From this width the layer list lies open over the map's left side.
const WIDE_MAP_PX = 560;
const LAYER_LIST_PX = 264;

export type ColoredCell = { ring: [number, number][]; color: string };

// The field's index map laid over satellite imagery (or the street map), so the farmer can see
// which part of the field is weaker. Until the map is ready, and on phones
// where it cannot load, the server-drawn SVG (`fallback`) shows instead.
// It fills its parent (MapFrame), whose overlays float above it; the zoom
// buttons keep the bottom right corner.
export function CropHealthMap({
  boundary,
  cells,
  pin,
  label,
  fallback,
}: {
  boundary: GeoPolygon;
  cells: ColoredCell[];
  pin: { latitude: number; longitude: number };
  label: string;
  fallback: ReactNode;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const dataKey = JSON.stringify({ boundary, cells, pin });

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
          style: SATELLITE_MAP_STYLE,
          bounds,
          // On a wide map the field sits clear of the layer list on the left.
          fitBoundsOptions: {
            padding: {
              top: 16,
              right: 16,
              bottom: 16,
              left: element.clientWidth >= WIDE_MAP_PX ? LAYER_LIST_PX : 16,
            },
            maxZoom: 18,
          },
          attributionControl: false,
          cooperativeGestures: true,
        });
        map.addControl(new maplibre.NavigationControl({ showCompass: false }), "bottom-right");
        addSatelliteBasemap(map);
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
  }, [dataKey]);

  return (
    <>
      <div
        ref={container}
        role="region"
        aria-label={label}
        // A style, not a class: changing className would drop the classes
        // MapLibre adds to this element.
        style={{ visibility: ready ? undefined : "hidden" }}
        className="size-full"
      />
      {ready ? null : (
        <div className="absolute inset-0 flex items-center justify-center bg-field p-6 lg:pl-64">
          <div className="w-full max-w-72">{fallback}</div>
        </div>
      )}
    </>
  );
}
