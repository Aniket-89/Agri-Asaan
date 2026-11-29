"use client";

import { useState } from "react";

import { Button } from "@/components/ui";
import { cornersToPolygon, type BoundaryProblem, type LngLat } from "@/lib/maps/boundary";

import { BoundaryEditor, type BoundaryEditorLabels } from "./boundary-editor";

// The boundary page's editor for an existing field: checked against the
// field's pin, and submits `boundary` (GeoJSON Polygon) in the surrounding
// form.
export function BoundaryDrawer({
  pin,
  initial,
  locale,
  labels,
}: {
  pin: { latitude: number; longitude: number };
  initial: LngLat[];
  locale: string;
  labels: BoundaryEditorLabels & { save: string };
}) {
  const [shape, setShape] = useState<{ corners: LngLat[]; problem: BoundaryProblem | null }>({
    corners: initial,
    problem: null,
  });

  return (
    <div className="space-y-3">
      <BoundaryEditor
        center={pin}
        pin={[pin.longitude, pin.latitude]}
        initial={initial}
        locale={locale}
        labels={labels}
        onChange={(corners, problem) => setShape({ corners, problem })}
      />
      <input
        type="hidden"
        name="boundary"
        value={shape.problem ? "" : JSON.stringify(cornersToPolygon(shape.corners))}
      />
      <Button type="submit" disabled={shape.problem !== null || shape.corners.length === 0}>
        {labels.save}
      </Button>
    </div>
  );
}
