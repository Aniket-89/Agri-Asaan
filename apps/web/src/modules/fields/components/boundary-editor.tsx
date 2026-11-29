"use client";

import "maplibre-gl/dist/maplibre-gl.css";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { GeoJSONSource, Map as MapLibreMap, Marker } from "maplibre-gl";
import { ArrowCounterClockwiseIcon, TrashIcon } from "@phosphor-icons/react";

import { addBasemapToggle, type BasemapLabels } from "@/components/maps/basemap-toggle";
import { loadMapLibre } from "@/components/maps/load-maplibre";
import { Button } from "@/components/ui";
import {
  ringAreaAcres,
  shapeProblem,
  type BoundaryProblem,
  type LngLat,
} from "@/lib/maps/boundary";
import { INDIA_VIEW, MAP_STYLE_URL, widenBounds } from "@/lib/maps/geo";

export type BoundaryEditorLabels = BasemapLabels & {
  map: string;
  hint: string;
  corners: string;
  area: string;
  undo: string;
  clear: string;
  cornerHandle: string;
  addCorner: string;
  loading: string;
  needsMap: string;
  problems: Record<BoundaryProblem, string>;
};

const FIELD_ZOOM = 17;
const AREA_ZOOM = 16;

function shapeData(corners: readonly LngLat[]): GeoJSON.FeatureCollection {
  if (corners.length >= 3) {
    return {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          properties: {},
          geometry: { type: "Polygon", coordinates: [[...corners, corners[0]]] },
        },
      ],
    };
  }
  if (corners.length === 2) {
    return {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          properties: {},
          geometry: { type: "LineString", coordinates: [...corners] },
        },
      ],
    };
  }
  return { type: "FeatureCollection", features: [] };
}

// Midpoints of each side, where a new corner can be added. An open line
// (two corners) has one side; a shape also closes back to its first corner.
function sideMidpoints(corners: readonly LngLat[]): { after: number; point: LngLat }[] {
  const sides = corners.length >= 3 ? corners.length : corners.length - 1;
  const result: { after: number; point: LngLat }[] = [];
  for (let index = 0; index < sides; index++) {
    const a = corners[index];
    const b = corners[(index + 1) % corners.length];
    result.push({ after: index, point: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] });
  }
  return result;
}

function handleElement(kind: "corner" | "side", label: string): HTMLElement {
  const element = document.createElement("button");
  element.type = "button";
  element.setAttribute("aria-label", label);
  element.className =
    kind === "corner"
      ? "size-6 cursor-grab rounded-full border-[3px] border-[#2e7d32] bg-white shadow"
      : "size-4 cursor-pointer rounded-full border-2 border-[#2e7d32] bg-white/70";
  // Stop the tap reaching the map, where it would add a corner.
  element.addEventListener("click", (event) => event.stopPropagation());
  return element;
}

// Tap the field's corners in order to draw its boundary, then drag any
// corner to adjust it, or drag (or tap) a side's middle handle to add a
// corner there. Checked as it changes with the limits the database enforces;
// the database checks again on save. `pin` is the field's pin; when null
// (a field drawn before it has one) the shape's centre stands in for it.
export function BoundaryEditor({
  center,
  pin,
  initial,
  locale,
  labels,
  onChange,
}: {
  center: { latitude: number; longitude: number } | null;
  pin: LngLat | null;
  initial: LngLat[];
  locale: string;
  labels: BoundaryEditorLabels;
  onChange?: (corners: LngLat[], problem: BoundaryProblem | null) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const maplibreRef = useRef<typeof import("maplibre-gl") | null>(null);
  const handlesRef = useRef<Marker[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [corners, setCorners] = useState<LngLat[]>(initial);
  const [history, setHistory] = useState<LngLat[][]>([]);
  const cornersRef = useRef(corners);
  useEffect(() => {
    cornersRef.current = corners;
  }, [corners]);

  const { satellite, streets } = labels;
  const pinLng = pin?.[0];
  const pinLat = pin?.[1];
  const startKey = JSON.stringify({ center, initial });

  const commitRef = useRef((next: LngLat[]) => {
    setHistory((past) => [...past, cornersRef.current]);
    setCorners(next);
  });

  useEffect(() => {
    const element = container.current;
    if (!element) {
      return;
    }
    const start = JSON.parse(startKey) as {
      center: { latitude: number; longitude: number } | null;
      initial: LngLat[];
    };
    let cancelled = false;

    async function boot() {
      try {
        const maplibre = await loadMapLibre();
        if (cancelled || !element) {
          return;
        }
        maplibreRef.current = maplibre;
        const focus: LngLat | null =
          pinLng !== undefined && pinLat !== undefined
            ? [pinLng, pinLat]
            : start.center
              ? [start.center.longitude, start.center.latitude]
              : null;
        const map = new maplibre.Map({
          container: element,
          style: MAP_STYLE_URL,
          center: focus ?? [INDIA_VIEW.longitude, INDIA_VIEW.latitude],
          zoom: focus ? (pinLng !== undefined ? FIELD_ZOOM : AREA_ZOOM) : INDIA_VIEW.zoom,
          attributionControl: { compact: true },
          cooperativeGestures: true,
          doubleClickZoom: false,
        });
        mapRef.current = map;
        map.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");
        // Standing in the field: jump to where the phone is.
        map.addControl(
          new maplibre.GeolocateControl({
            positionOptions: { enableHighAccuracy: true },
            fitBoundsOptions: { maxZoom: FIELD_ZOOM },
          }),
          "top-right"
        );
        addBasemapToggle(map, "satellite", { satellite, streets });
        if (start.initial.length >= 3) {
          const lngs = start.initial.map(([lng]) => lng);
          const lats = start.initial.map(([, lat]) => lat);
          // The field fills about a quarter of the map, leaving room to
          // see its neighbours and to drag corners outwards.
          map.fitBounds(
            widenBounds([
              [Math.min(...lngs), Math.min(...lats)],
              [Math.max(...lngs), Math.max(...lats)],
            ]),
            { padding: 16, maxZoom: 18, duration: 0 }
          );
        }
        map.on("error", () => {
          if (!map.loaded()) {
            setState("failed");
          }
        });
        if (pinLng !== undefined && pinLat !== undefined) {
          new maplibre.Marker({ color: "#2a679e", scale: 0.8 })
            .setLngLat([pinLng, pinLat])
            .addTo(map);
        }
        map.on("load", () => {
          map.addSource("draft", { type: "geojson", data: shapeData([]) });
          map.addLayer({
            id: "draft-fill",
            type: "fill",
            source: "draft",
            filter: ["==", ["geometry-type"], "Polygon"],
            paint: { "fill-color": "#8cc63f", "fill-opacity": 0.3 },
          });
          map.addLayer({
            id: "draft-line",
            type: "line",
            source: "draft",
            paint: { "line-color": "#c6f36b", "line-width": 3 },
          });
          setState("ready");
        });
        map.on("click", (event) => {
          const target = event.originalEvent.target;
          if (target instanceof Element && target.closest(".maplibregl-marker")) {
            return;
          }
          commitRef.current([...cornersRef.current, [event.lngLat.lng, event.lngLat.lat]]);
        });
      } catch {
        if (!cancelled) {
          setState("failed");
        }
      }
    }

    void boot();
    return () => {
      cancelled = true;
      handlesRef.current = [];
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [startKey, pinLng, pinLat, satellite, streets]);

  // Redraw the shape and its handles whenever the corners change.
  useEffect(() => {
    const map = mapRef.current;
    const maplibre = maplibreRef.current;
    if (state !== "ready" || !map || !maplibre) {
      return;
    }
    const source = map.getSource("draft") as GeoJSONSource | undefined;
    const draw = (shape: readonly LngLat[]) => source?.setData(shapeData(shape));
    draw(corners);

    for (const handle of handlesRef.current) {
      handle.remove();
    }
    const handles: Marker[] = [];

    corners.forEach((corner, index) => {
      const marker = new maplibre.Marker({
        element: handleElement(
          "corner",
          labels.cornerHandle.replace("{number}", String(index + 1))
        ),
        draggable: true,
      })
        .setLngLat(corner)
        .addTo(map);
      const moved = (): LngLat[] => {
        const { lng, lat } = marker.getLngLat();
        return corners.map((point, at) => (at === index ? [lng, lat] : point));
      };
      marker.on("drag", () => draw(moved()));
      marker.on("dragend", () => commitRef.current(moved()));
      handles.push(marker);
    });

    for (const side of sideMidpoints(corners)) {
      const element = handleElement("side", labels.addCorner);
      let dragged = false;
      const marker = new maplibre.Marker({ element, draggable: true })
        .setLngLat(side.point)
        .addTo(map);
      const inserted = (point: LngLat): LngLat[] => [
        ...corners.slice(0, side.after + 1),
        point,
        ...corners.slice(side.after + 1),
      ];
      const dropped = (): LngLat => {
        const { lng, lat } = marker.getLngLat();
        return [lng, lat];
      };
      // A tap adds the corner in the middle; a drag adds it where dropped.
      element.addEventListener("click", () => {
        if (dragged) {
          dragged = false;
          return;
        }
        commitRef.current(inserted(side.point));
      });
      marker.on("dragstart", () => {
        dragged = true;
      });
      marker.on("drag", () => draw(inserted(dropped())));
      marker.on("dragend", () => commitRef.current(inserted(dropped())));
      handles.push(marker);
    }
    handlesRef.current = handles;
  }, [corners, state, labels.cornerHandle, labels.addCorner]);

  const problem = shapeProblem(corners, pin);

  const reportChange = useEffectEvent(() => onChange?.(corners, problem));
  useEffect(() => {
    reportChange();
  }, [corners, problem]);

  const acres = ringAreaAcres(corners);
  const areaText = new Intl.NumberFormat(locale === "hi" ? "hi-IN" : "en-IN", {
    maximumFractionDigits: 2,
  }).format(acres);

  return (
    <div className="space-y-3">
      <p className="text-sm text-ink-muted">{labels.hint}</p>
      <div className="relative">
        <div
          ref={container}
          role="region"
          aria-label={labels.map}
          className="h-[26rem] w-full overflow-hidden rounded-xl bg-field shadow-inset"
        />
        {state !== "ready" ? (
          <p
            role="status"
            className="pointer-events-none absolute inset-0 flex items-center justify-center p-4 text-center text-sm text-ink-muted"
          >
            {state === "loading" ? labels.loading : labels.needsMap}
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold text-ink tabular-nums" aria-live="polite">
          {labels.corners.replace("{count}", String(corners.length))}
          {corners.length >= 3 ? `, ${labels.area.replace("{area}", areaText)}` : ""}
        </p>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={history.length === 0}
            onClick={() => {
              setCorners(history[history.length - 1] ?? []);
              setHistory((past) => past.slice(0, -1));
            }}
          >
            <ArrowCounterClockwiseIcon className="size-4" aria-hidden />
            {labels.undo}
          </Button>
          <Button
            type="button"
            variant="quiet"
            size="sm"
            disabled={corners.length === 0}
            onClick={() => commitRef.current([])}
          >
            <TrashIcon className="size-4" aria-hidden />
            {labels.clear}
          </Button>
        </div>
      </div>

      {problem && corners.length > 0 ? (
        <p role="alert" className="rounded-xl bg-sun-soft px-3 py-2 text-sm text-sun-ink">
          {labels.problems[problem]}
        </p>
      ) : null}
    </div>
  );
}
