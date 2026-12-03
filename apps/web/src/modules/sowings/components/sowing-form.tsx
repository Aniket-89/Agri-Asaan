import Link from "next/link";

import { Button, buttonClass, controlOnTintClass, Field } from "@/components/ui";
import type { Dictionary } from "@/lib/i18n";
import type { CropGroup } from "@/modules/fields/crop-groups";

import { SowingFields } from "./sowing-fields";

// "Record a sowing" on the field page (ADR 0033): the crop (the field's
// current one by default), then the shared sowing fields.
export function SowingForm({
  action,
  sowingId,
  crops,
  currentCropId,
  today,
  cancelHref,
  t,
}: {
  action: (formData: FormData) => Promise<void>;
  sowingId: string;
  crops: CropGroup[];
  currentCropId: string;
  today: string;
  cancelHref: string;
  t: Dictionary;
}) {
  const s = t.sowings;
  return (
    <form action={action} className="grid gap-4 rounded-[14px] bg-field p-4 sm:grid-cols-2">
      <Field label={s.crop} hint={s.cropHint} className="sm:col-span-2">
        <select name="cropId" required defaultValue={currentCropId} className={controlOnTintClass}>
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
      <SowingFields
        sowingId={sowingId}
        today={today}
        required
        controlClass={controlOnTintClass}
        t={s}
      />
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        <Button>{s.save}</Button>
        <Link href={cancelHref} scroll={false} className={buttonClass({ variant: "quiet" })}>
          {s.cancel}
        </Link>
      </div>
    </form>
  );
}
