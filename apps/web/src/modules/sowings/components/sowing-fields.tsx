import { Field } from "@/components/ui";
import type { Dictionary } from "@/lib/i18n";

import { INPUT_MAX, SOWING_INPUTS, VARIETY_MAX } from "../sowing.schema";

// Sowing date, variety and what was applied at sowing (ADR 0033), shared by
// the add-field form and the field page's "Record a sowing" form. The id is
// generated on the server for each form, so a repeated submit is one record.
// `required` is false on the add-field form, where the section is optional.
export function SowingFields({
  sowingId,
  today,
  required,
  controlClass,
  t,
}: {
  sowingId: string;
  today: string;
  required: boolean;
  controlClass: string;
  t: Dictionary["sowings"];
}) {
  return (
    <>
      <input type="hidden" name="sowingId" value={sowingId} />
      <Field label={t.sownOn}>
        <input
          name="sownOn"
          type="date"
          min="1990-01-01"
          max={today}
          required={required}
          className={controlClass}
        />
      </Field>
      <Field label={t.variety}>
        <input
          name="variety"
          maxLength={VARIETY_MAX}
          placeholder={t.varietyPlaceholder}
          className={controlClass}
        />
      </Field>
      <fieldset className="grid gap-4 sm:col-span-2 sm:grid-cols-2">
        <legend className="mb-2 text-sm font-semibold text-ink">{t.inputsLegend}</legend>
        {SOWING_INPUTS.map((kind) => (
          <Field key={kind} label={t.inputs[kind]}>
            <input
              name={kind}
              maxLength={INPUT_MAX}
              placeholder={t.inputPlaceholders[kind]}
              className={controlClass}
            />
          </Field>
        ))}
      </fieldset>
    </>
  );
}
