"use client";

import "maplibre-gl/dist/maplibre-gl.css";

import { useEffect, useRef, useState } from "react";
import type { Map as MapLibreMap } from "maplibre-gl";
import {
  CircleNotchIcon,
  DroneIcon,
  FileArrowUpIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";

import { addBasemapToggle, type BasemapLabels } from "@/components/maps/basemap-toggle";
import { loadMapLibre } from "@/components/maps/load-maplibre";
import { buttonClass } from "@/components/ui/button-class";
import { format } from "@/lib/i18n/format";
import type { GeoPolygon } from "@/lib/maps/geo";
import { MAP_STYLE_URL, widenBounds } from "@/lib/maps/geo";

import {
  colorize,
  computeIndex,
  DRONE_INDICES,
  findHotspots,
  insideMask,
  pixelSizeMetres,
  presetForBands,
  summarize,
  type CameraPreset,
  type Direction,
  type DroneIndex,
  type Hotspot,
  type SurveySummary,
} from "../drone-survey";
import { INDEX_SCALES } from "../indices";
import { HealthZones } from "./health-zones";
import { IndexLegend } from "./index-heatmap";

export type DroneSurveyLabels = {
  demoNotice: string;
  upload: string;
  uploadHint: string;
  useSample: string;
  reading: string;
  computing: string;
  errors: { notTiff: string; tooLarge: string; bands: string; failed: string };
  fileFacts: string;
  pixelSize: string;
  cameras: Record<CameraPreset["id"], string>;
  indices: Record<DroneIndex, string>;
  indexHints: Record<DroneIndex, string>;
  fieldAverage: string;
  status: { good: string; watch: string; stressed: string };
  zonesHeading: string;
  zones: { good: string; watch: string; stressed: string; hidden: string };
  zoneRanges: { good: string; watch: string; stressed: string; hidden: string };
  zoneShare: string;
  hotspotsHeading: string;
  hotspot: string;
  noHotspots: string;
  directions: Record<Direction, string>;
  aligned: string;
  low: string;
  high: string;
  map: string;
  another: string;
} & BasemapLabels;

// Largest side the image is read at: enough detail for a phone screen and
// quick to process on a low-end device.
const MAX_SIDE = 900;
const MAX_FILE_BYTES = 200 * 1024 * 1024;
const SAMPLE_URL = "/demo/drone-survey-sample.tif";

type Raster = {
  name: string;
  width: number;
  height: number;
  // Read size before any downsampling.
  sourceWidth: number;
  sourceHeight: number;
  bands: ArrayLike<number>[];
  preset: CameraPreset;
  pixelMetres: number;
};

type State =
  | { step: "idle" }
  | { step: "reading" }
  | { step: "error"; message: string }
  | { step: "ready"; raster: Raster };

async function readTiff(
  buffer: ArrayBuffer,
  name: string,
  latitude: number
): Promise<Raster | "bands"> {
  const { fromArrayBuffer } = await import("geotiff");
  const tiff = await fromArrayBuffer(buffer);
  const image = await tiff.getImage();
  const preset = presetForBands(image.getSamplesPerPixel());
  if (!preset) {
    return "bands";
  }
  const sourceWidth = image.getWidth();
  const sourceHeight = image.getHeight();
  const scale = Math.min(1, MAX_SIDE / Math.max(sourceWidth, sourceHeight));
  const width = Math.max(1, Math.round(sourceWidth * scale));
  const height = Math.max(1, Math.round(sourceHeight * scale));
  const rasters = await image.readRasters({ width, height, resampleMethod: "bilinear" });
  let resolution = 0;
  try {
    resolution = image.getResolution()[0];
  } catch {
    // No georeferencing in the file; the pixel size stays unknown.
  }
  return {
    name,
    width,
    height,
    sourceWidth,
    sourceHeight,
    bands: Array.from(
      { length: preset.bandCount },
      (_, band) => rasters[band] as ArrayLike<number>
    ),
    preset,
    pixelMetres: resolution ? pixelSizeMetres(resolution, latitude) : 0,
  };
}

// Pilot demo (ADR 0028): load a multispectral drone GeoTIFF (or the bundled
// sample flight) in the browser, compute NDVI or NDRE for every pixel and
// show it over the field. Nothing is uploaded or stored; the image is
// stretched onto the field boundary.
export function DroneSurvey({
  boundary,
  acres,
  locale,
  labels,
}: {
  boundary: GeoPolygon;
  acres: number;
  locale: string;
  labels: DroneSurveyLabels;
}) {
  const [state, setState] = useState<State>({ step: "idle" });
  const [kind, setKind] = useState<DroneIndex>("ndvi");
  const ring = boundary.coordinates[0];
  const latitude = ring.reduce((sum, [, lat]) => sum + lat, 0) / ring.length;
  const numberFormat = (digits: number) =>
    new Intl.NumberFormat(locale === "hi" ? "hi-IN" : "en-IN", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });

  async function load(source: () => Promise<{ buffer: ArrayBuffer; name: string }>) {
    setState({ step: "reading" });
    try {
      const { buffer, name } = await source();
      const raster = await readTiff(buffer, name, latitude);
      setState(
        raster === "bands"
          ? { step: "error", message: labels.errors.bands }
          : { step: "ready", raster }
      );
    } catch {
      setState({ step: "error", message: labels.errors.failed });
    }
  }

  function onFile(file: File | undefined) {
    if (!file) {
      return;
    }
    if (!/\.tiff?$/i.test(file.name)) {
      setState({ step: "error", message: labels.errors.notTiff });
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setState({ step: "error", message: labels.errors.tooLarge });
      return;
    }
    void load(async () => ({ buffer: await file.arrayBuffer(), name: file.name }));
  }

  function useSample() {
    void load(async () => {
      const response = await fetch(SAMPLE_URL);
      if (!response.ok) {
        throw new Error("Sample unavailable");
      }
      return { buffer: await response.arrayBuffer(), name: "drone-survey-sample.tif" };
    });
  }

  return (
    <div className="space-y-4">
      <p className="rounded-xl bg-sun-soft px-3 py-2 text-sm text-sun-ink">{labels.demoNotice}</p>

      {state.step === "ready" ? (
        <SurveyResult
          raster={state.raster}
          kind={kind}
          onKind={setKind}
          boundary={boundary}
          acres={acres}
          labels={labels}
          numberFormat={numberFormat}
          onReset={() => setState({ step: "idle" })}
        />
      ) : (
        <div className="space-y-3 rounded-2xl border-2 border-dashed border-leaf/60 bg-surface/60 p-5 text-center">
          <DroneIcon weight="duotone" className="mx-auto size-10 text-leaf-ink" aria-hidden />
          <p className="text-sm text-ink-muted">{labels.uploadHint}</p>
          {state.step === "reading" ? (
            <p
              role="status"
              className="flex items-center justify-center gap-2 font-semibold text-ink"
            >
              <CircleNotchIcon
                weight="bold"
                className="size-5 motion-safe:animate-spin"
                aria-hidden
              />
              {labels.reading}
            </p>
          ) : (
            <div className="flex flex-wrap justify-center gap-2">
              <label className={`${buttonClass()} cursor-pointer`}>
                <FileArrowUpIcon weight="bold" className="size-5" aria-hidden />
                {labels.upload}
                <input
                  type="file"
                  accept=".tif,.tiff,image/tiff"
                  className="sr-only"
                  onChange={(event) => onFile(event.target.files?.[0])}
                />
              </label>
              <button
                type="button"
                onClick={useSample}
                className={buttonClass({ variant: "secondary" })}
              >
                <DroneIcon weight="bold" className="size-5" aria-hidden />
                {labels.useSample}
              </button>
            </div>
          )}
          {state.step === "error" ? (
            <p role="alert" className="flex items-center justify-center gap-2 text-sm text-clay">
              <WarningCircleIcon weight="bold" className="size-4" aria-hidden />
              {state.message}
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
}

function SurveyResult({
  raster,
  kind,
  onKind,
  boundary,
  acres,
  labels,
  numberFormat,
  onReset,
}: {
  raster: Raster;
  kind: DroneIndex;
  onKind: (kind: DroneIndex) => void;
  boundary: GeoPolygon;
  acres: number;
  labels: DroneSurveyLabels;
  numberFormat: (digits: number) => Intl.NumberFormat;
  onReset: () => void;
}) {
  const [analysis, setAnalysis] = useState<{
    kind: DroneIndex;
    image: string;
    summary: SurveySummary;
    hotspots: Hotspot[];
  } | null>(null);

  // Computing every pixel takes a moment on a slow phone; it runs after
  // paint so the "Calculating" message shows first.
  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      const ring = boundary.coordinates[0];
      const values = computeIndex(kind, raster.bands, raster.preset);
      const mask = insideMask(ring, raster.width, raster.height);
      const canvas = document.createElement("canvas");
      canvas.width = raster.width;
      canvas.height = raster.height;
      const context = canvas.getContext("2d");
      if (!context || cancelled) {
        return;
      }
      context.putImageData(
        new ImageData(colorize(kind, values, mask), raster.width, raster.height),
        0,
        0
      );
      setAnalysis({
        kind,
        image: canvas.toDataURL("image/png"),
        summary: summarize(kind, values, mask),
        hotspots: findHotspots(kind, values, mask, raster.width, raster.height),
      });
    }, 30);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [kind, raster, boundary]);

  const two = numberFormat(2);
  const { good, watch } = INDEX_SCALES[kind];
  const index = labels.indices[kind];
  const current = analysis?.kind === kind ? analysis : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1 rounded-xl bg-field p-1" role="group" aria-label={labels.map}>
          {DRONE_INDICES.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={option === kind}
              onClick={() => onKind(option)}
              className={`min-h-10 rounded-lg px-4 text-sm font-semibold ${
                option === kind ? "bg-surface text-ink shadow-soft" : "text-ink-muted"
              }`}
            >
              {labels.indices[option]}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onReset}
          className={buttonClass({ variant: "quiet", size: "sm" })}
        >
          {labels.another}
        </button>
      </div>
      <p className="text-sm text-ink-muted">{labels.indexHints[kind]}</p>

      {current ? (
        <>
          <OverlayMap
            image={current.image}
            boundary={boundary}
            label={labels.map}
            basemap={{ satellite: labels.satellite, streets: labels.streets }}
          />
          <IndexLegend kind={kind} low={labels.low} high={labels.high} />
          <p className="text-xs text-ink-muted">{labels.aligned}</p>

          {current.summary.mean !== null ? (
            <p className="text-sm text-ink-muted">
              {labels.fieldAverage}{" "}
              <span className="text-lg font-bold text-ink tabular-nums">
                {two.format(current.summary.mean)}
              </span>
            </p>
          ) : null}

          <HealthZones
            shares={current.summary.shares}
            acres={acres}
            heading={labels.zonesHeading}
            labels={labels.zones}
            ranges={{
              good: format(labels.zoneRanges.good, { index, value: two.format(good) }),
              watch: format(labels.zoneRanges.watch, {
                index,
                low: two.format(watch),
                high: two.format(good),
              }),
              stressed: format(labels.zoneRanges.stressed, { index, value: two.format(watch) }),
              hidden: labels.zoneRanges.hidden,
            }}
            formatShare={(share, zoneAcres) =>
              format(labels.zoneShare, {
                pct: String(Math.round(share * 100)),
                acres: numberFormat(1).format(zoneAcres),
              })
            }
          />

          <section className="space-y-2">
            <h3 className="text-sm font-semibold text-ink">{labels.hotspotsHeading}</h3>
            {current.hotspots.length === 0 ? (
              <p className="text-sm text-ink-muted">{labels.noHotspots}</p>
            ) : (
              <ul className="space-y-2">
                {current.hotspots.map((spot) => (
                  <li
                    key={spot.direction}
                    className="flex items-start gap-2.5 rounded-xl bg-clay-soft px-3 py-2 text-sm text-ink"
                  >
                    <WarningCircleIcon
                      weight="fill"
                      className="mt-0.5 size-4 shrink-0 text-clay"
                      aria-hidden
                    />
                    {format(labels.hotspot, {
                      place: labels.directions[spot.direction],
                      index,
                      value: two.format(spot.mean),
                      acres: numberFormat(1).format(spot.share * acres),
                    })}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      ) : (
        <p
          role="status"
          className="flex h-40 items-center justify-center gap-2 rounded-xl bg-field text-ink"
        >
          <CircleNotchIcon weight="bold" className="size-5 motion-safe:animate-spin" aria-hidden />
          {labels.computing}
        </p>
      )}

      <p className="text-xs text-ink-muted">
        {format(labels.fileFacts, {
          name: raster.name,
          width: String(raster.sourceWidth),
          height: String(raster.sourceHeight),
          bands: String(raster.preset.bandCount),
          camera: labels.cameras[raster.preset.id],
        })}
        {raster.pixelMetres
          ? ` ${format(labels.pixelSize, { cm: String(Math.round(raster.pixelMetres * 100)) })}`
          : ""}
      </p>
    </div>
  );
}

// The coloured index image laid over the field on the satellite map, with
// the field outline on top.
function OverlayMap({
  image,
  boundary,
  label,
  basemap,
}: {
  image: string;
  boundary: GeoPolygon;
  label: string;
  basemap: BasemapLabels;
}) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  // The latest picture, for the map to pick up once it has loaded.
  const imageRef = useRef(image);
  const { satellite, streets } = basemap;

  // The map is made once per field; a new image only swaps the picture.
  useEffect(() => {
    const element = container.current;
    if (!element) {
      return;
    }
    let cancelled = false;
    const ring = boundary.coordinates[0];
    const lngs = ring.map(([lng]) => lng);
    const lats = ring.map(([, lat]) => lat);
    const west = Math.min(...lngs);
    const east = Math.max(...lngs);
    const south = Math.min(...lats);
    const north = Math.max(...lats);

    async function start() {
      const maplibre = await loadMapLibre();
      if (cancelled || !element) {
        return;
      }
      const map = new maplibre.Map({
        container: element,
        style: MAP_STYLE_URL,
        bounds: widenBounds([
          [west, south],
          [east, north],
        ]),
        fitBoundsOptions: { padding: 16, maxZoom: 19 },
        attributionControl: { compact: true },
        cooperativeGestures: true,
      });
      mapRef.current = map;
      map.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");
      addBasemapToggle(map, "satellite", { satellite, streets });
      map.on("load", () => {
        map.addSource("drone", {
          type: "image",
          url: imageRef.current,
          coordinates: [
            [west, north],
            [east, north],
            [east, south],
            [west, south],
          ],
        });
        map.addLayer({
          id: "drone",
          type: "raster",
          source: "drone",
          paint: { "raster-opacity": 0.9 },
        });
        map.addSource("outline", {
          type: "geojson",
          data: { type: "Feature", properties: {}, geometry: boundary },
        });
        map.addLayer({
          id: "outline",
          type: "line",
          source: "outline",
          paint: { "line-color": "#17251b", "line-width": 2.5 },
        });
      });
    }

    void start();
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [boundary, satellite, streets]);

  useEffect(() => {
    imageRef.current = image;
    const map = mapRef.current;
    const source = map?.getSource("drone");
    if (source && "updateImage" in source) {
      (source as { updateImage: (options: { url: string }) => void }).updateImage({ url: image });
    }
  }, [image]);

  return (
    <div
      ref={container}
      role="region"
      aria-label={label}
      className="h-96 w-full overflow-hidden rounded-xl bg-field shadow-inset"
    />
  );
}
