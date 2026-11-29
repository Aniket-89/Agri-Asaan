"use client";

import { useEffect, useRef, useState } from "react";
import { MapPinIcon, PolygonIcon } from "@phosphor-icons/react";

import { PinPicker } from "@/components/maps/pin-picker";
import { UseLocationButton } from "@/components/shared/use-location-button";
import { controlOnTintClass, Field } from "@/components/ui";
import {
  cornersToPolygon,
  ringCentroid,
  type BoundaryProblem,
  type LngLat,
} from "@/lib/maps/boundary";
import { parseCoordinate } from "@/lib/maps/geo";

import { BoundaryEditor, type BoundaryEditorLabels } from "./boundary-editor";

type Mode = "pin" | "boundary";

export type FieldLocationLabels = {
  legend: string;
  modePin: string;
  modeBoundary: string;
  boundaryNote: string;
  finishBoundary: string;
  picker: string;
  pickHint: string;
  failed: string;
  latitude: string;
  longitude: string;
  useMyLocation: string;
  locating: string;
  locationUnavailable: string;
  editor: BoundaryEditorLabels;
};

type Point = { latitude: number; longitude: number };

// The location part of "Add a field": drop a pin (tap, drag, GPS or typed
// coordinates), or draw the boundary, which is optional. A drawn boundary
// also sets the pin, at its centre. Both post `latitude`/`longitude`; the
// boundary mode also posts `boundary` (GeoJSON Polygon).
export function FieldLocationInput({
  center,
  locale,
  labels,
}: {
  center: Point | null;
  locale: string;
  labels: FieldLocationLabels;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<Mode>("pin");
  // Where the other mode left off, so switching keeps the farmer's place.
  const [carried, setCarried] = useState<Point | null>(null);
  const [shape, setShape] = useState<{ corners: LngLat[]; problem: BoundaryProblem | null }>({
    corners: [],
    problem: "tooFewCorners",
  });
  const [blocked, setBlocked] = useState(false);
  const problemRef = useRef(shape.problem);
  useEffect(() => {
    problemRef.current = shape.problem;
  }, [shape.problem]);

  const centroid = ringCentroid(shape.corners);

  function switchTo(next: Mode) {
    if (next === mode) {
      return;
    }
    if (next === "boundary") {
      const form = root.current?.closest("form");
      const latitude = form?.elements.namedItem("latitude");
      const longitude = form?.elements.namedItem("longitude");
      const lat = latitude instanceof HTMLInputElement ? parseCoordinate(latitude.value, 90) : null;
      const lng =
        longitude instanceof HTMLInputElement ? parseCoordinate(longitude.value, 180) : null;
      setCarried(lat !== null && lng !== null ? { latitude: lat, longitude: lng } : null);
    } else {
      setCarried(centroid ? { latitude: centroid[1], longitude: centroid[0] } : null);
    }
    setBlocked(false);
    setMode(next);
  }

  // In boundary mode the form can only be sent with a finished boundary.
  useEffect(() => {
    const form = root.current?.closest("form");
    if (!form || mode !== "boundary") {
      return;
    }
    const guard = (event: SubmitEvent) => {
      if (problemRef.current) {
        event.preventDefault();
        setBlocked(true);
      }
    };
    form.addEventListener("submit", guard);
    return () => form.removeEventListener("submit", guard);
  }, [mode]);

  const coordinate = (value: number | undefined) => (value === undefined ? "" : value.toFixed(6));

  return (
    <div ref={root} className="space-y-4">
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-ink">{labels.legend}</legend>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              ["pin", labels.modePin, MapPinIcon],
              ["boundary", labels.modeBoundary, PolygonIcon],
            ] as const
          ).map(([value, text, Icon]) => (
            <button
              key={value}
              type="button"
              aria-pressed={mode === value}
              onClick={() => switchTo(value)}
              className={`flex min-h-12 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold transition-colors ${
                mode === value
                  ? "bg-brand text-white"
                  : "bg-surface text-ink shadow-inset hover:bg-field"
              }`}
            >
              <Icon weight="bold" className="size-5" aria-hidden />
              {text}
            </button>
          ))}
        </div>
      </fieldset>

      {mode === "pin" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <PinPicker
              latitudeName="latitude"
              longitudeName="longitude"
              center={carried ?? center}
              label={labels.picker}
              labels={{
                hint: labels.pickHint,
                loading: labels.editor.loading,
                failed: labels.failed,
                satellite: labels.editor.satellite,
                streets: labels.editor.streets,
              }}
            />
          </div>
          <div className="sm:col-span-2">
            <UseLocationButton
              latitudeName="latitude"
              longitudeName="longitude"
              labels={{
                idle: labels.useMyLocation,
                locating: labels.locating,
                unavailable: labels.locationUnavailable,
              }}
            />
          </div>
          <Field label={labels.latitude}>
            <input
              name="latitude"
              type="number"
              inputMode="decimal"
              step="0.000001"
              min="-90"
              max="90"
              required
              defaultValue={coordinate(carried?.latitude)}
              className={controlOnTintClass}
            />
          </Field>
          <Field label={labels.longitude}>
            <input
              name="longitude"
              type="number"
              inputMode="decimal"
              step="0.000001"
              min="-180"
              max="180"
              required
              defaultValue={coordinate(carried?.longitude)}
              className={controlOnTintClass}
            />
          </Field>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-ink-muted">{labels.boundaryNote}</p>
          <BoundaryEditor
            center={carried ?? center}
            pin={null}
            initial={[]}
            locale={locale}
            labels={labels.editor}
            onChange={(corners, problem) => {
              setShape({ corners, problem });
              if (!problem) {
                setBlocked(false);
              }
            }}
          />
          {blocked ? (
            <p role="alert" className="rounded-xl bg-sun-soft px-3 py-2 text-sm text-sun-ink">
              {labels.finishBoundary}
            </p>
          ) : null}
          <input
            type="hidden"
            name="boundary"
            value={shape.problem ? "" : JSON.stringify(cornersToPolygon(shape.corners))}
          />
          <input type="hidden" name="latitude" value={coordinate(centroid?.[1])} />
          <input type="hidden" name="longitude" value={coordinate(centroid?.[0])} />
        </div>
      )}
    </div>
  );
}
