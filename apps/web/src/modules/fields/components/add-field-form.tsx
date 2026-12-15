import Link from "next/link";
import type { ReactNode } from "react";

import { Button, buttonClass, controlOnTintClass, Field, Panel } from "@/components/ui";
import type { Dictionary } from "@/lib/i18n";

import type { CropGroup } from "../crop-groups";
import { FieldLocationInput } from "./field-location-input";

// "Add a field" for a farmer: used by staff on the farmer page and by the
// farmer on their own page (ADR 0021). The database decides who may add.
// Opened by an "Add a field" button, which links to the page with `?add=1`.
// `extra` holds more optional sections, such as the sowing details.
export function AddFieldForm({
  action,
  farmerId,
  crops,
  center,
  cancelHref,
  extra,
  locale,
  t,
}: {
  action: (formData: FormData) => Promise<void>;
  farmerId: string;
  crops: CropGroup[];
  center: { latitude: number; longitude: number } | null;
  // Closes the form; absent when adding is the only thing to do.
  cancelHref?: string;
  extra?: ReactNode;
  locale: string;
  t: Dictionary;
}) {
  return (
    <Panel
      id="add-field"
      title={t.fields.add}
      className="max-w-4xl scroll-mt-20"
      action={
        cancelHref ? (
          <Link
            href={cancelHref}
            scroll={false}
            className={buttonClass({ variant: "quiet", size: "sm" })}
          >
            {t.fields.cancelAdd}
          </Link>
        ) : null
      }
    >
      <form action={action} className="grid gap-4 sm:grid-cols-2">
        <input type="hidden" name="farmerId" value={farmerId} />
        <Field label={t.fields.name} className="sm:col-span-2">
          <input name="name" required maxLength={120} className={controlOnTintClass} />
        </Field>
        <Field label={t.fields.crop}>
          <select name="cropId" required defaultValue="" className={controlOnTintClass}>
            <option value="" disabled>
              {t.fields.chooseCrop}
            </option>
            {crops.map((group) => (
              <optgroup key={group.category} label={t.fields.cropCategories[group.category]}>
                {group.crops.map((crop) => (
                  <option key={crop.id} value={crop.id}>
                    {crop.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </Field>
        <Field label={t.fields.area}>
          <input
            name="areaAcres"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0.01"
            max="10000"
            required
            className={controlOnTintClass}
          />
        </Field>
        <div className="sm:col-span-2">
          <FieldLocationInput
            center={center}
            locale={locale}
            labels={{
              legend: t.fields.locationLegend,
              modePin: t.fields.modePin,
              modeBoundary: t.fields.modeBoundary,
              boundaryNote: t.fields.boundaryNote,
              finishBoundary: t.fields.finishBoundary,
              picker: t.maps.picker,
              pickHint: t.maps.pickHint,
              failed: t.maps.pickFailed,
              latitude: t.fields.latitude,
              longitude: t.fields.longitude,
              useMyLocation: t.fields.useMyLocation,
              locating: t.fields.locating,
              locationUnavailable: t.fields.locationUnavailable,
              editor: {
                map: t.boundary.map,
                hint: t.boundary.hint,
                corners: t.boundary.corners,
                area: t.boundary.area,
                undo: t.boundary.undo,
                clear: t.boundary.clear,
                cornerHandle: t.boundary.cornerHandle,
                addCorner: t.boundary.addCorner,
                loading: t.maps.loading,
                needsMap: t.boundary.needsMap,
                problems: t.boundary.problems,
                satellite: t.maps.satellite,
                streets: t.maps.streets,
              },
            }}
          />
        </div>
        {extra ? <div className="sm:col-span-2">{extra}</div> : null}
        <Button className="sm:col-span-2" block>
          {t.fields.submit}
        </Button>
      </form>
    </Panel>
  );
}
