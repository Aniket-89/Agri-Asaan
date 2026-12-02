"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { CircleNotchIcon, WarningCircleIcon } from "@phosphor-icons/react";

import { buttonClass, controlOnTintClass, Field } from "@/components/ui";
import type { Dictionary } from "@/lib/i18n";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

import { SOIL_PARAM_SPECS, SOIL_PARAMS, type SoilParam } from "../soil-params";
import {
  REPORT_BUCKET,
  REPORT_MAX_BYTES,
  REPORT_TYPES,
  reportPath,
  type SoilValues,
} from "../soil-test.schema";

type Texts = Dictionary["soilTests"];

export type SoilTestFormInitial = {
  testedOn: string;
  labName: string | null;
  sampleId: string | null;
  values: SoilValues;
  hasReport: boolean;
};

// Add or edit one soil test (ADR 0029). A chosen report file is uploaded
// from the browser straight to Storage under the user's session (the file
// can be larger than a server request allows); the form then goes to the
// server action with the file's path. Storage and table RLS both decide
// whether this user may write for this field.
export function SoilTestForm({
  action,
  tenantId,
  fieldId,
  testId,
  initial,
  today,
  cancelHref,
  t,
}: {
  action: (formData: FormData) => Promise<void>;
  tenantId: string;
  fieldId: string;
  testId: string;
  initial: SoilTestFormInitial | null;
  today: string;
  cancelHref: string;
  t: Texts;
}) {
  const [phase, setPhase] = useState<"idle" | "uploading" | "saving">("idle");
  const [fileError, setFileError] = useState<string | null>(null);
  const busy = phase !== "idle";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) {
      return;
    }
    const formData = new FormData(event.currentTarget);
    const file = formData.get("report");
    formData.delete("report");
    setFileError(null);

    if (file instanceof File && file.size > 0) {
      const extension = REPORT_TYPES[file.type];
      if (!extension) {
        setFileError(t.fileErrors.type);
        return;
      }
      if (file.size > REPORT_MAX_BYTES) {
        setFileError(t.fileErrors.size);
        return;
      }
      setPhase("uploading");
      const path = reportPath(tenantId, fieldId, crypto.randomUUID(), extension);
      const { error } = await createSupabaseBrowserClient()
        .storage.from(REPORT_BUCKET)
        .upload(path, file, { contentType: file.type, upsert: false });
      if (error) {
        setPhase("idle");
        setFileError(t.fileErrors.upload);
        return;
      }
      formData.set("reportPath", path);
    }

    setPhase("saving");
    // Redirects back to the field page; it only returns if navigation fails.
    await action(formData);
    setPhase("idle");
  }

  const valueInput = (param: SoilParam) => {
    const spec = SOIL_PARAM_SPECS[param];
    const unit = spec.unit === "none" ? "" : ` (${t.units[spec.unit]})`;
    return (
      <Field key={param} label={`${t.params[param]}${unit}`}>
        <input
          name={param}
          type="number"
          inputMode="decimal"
          step="any"
          min={0}
          max={spec.max}
          defaultValue={initial?.values[param] ?? ""}
          className={controlOnTintClass}
        />
      </Field>
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 rounded-xl bg-canvas p-4">
      <h3 className="text-base font-bold text-ink">{initial ? t.editTitle : t.addTitle}</h3>
      <input type="hidden" name="id" value={testId} />

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={t.testedOn}>
          <input
            name="testedOn"
            type="date"
            required
            min="1990-01-01"
            max={today}
            defaultValue={initial?.testedOn ?? today}
            className={controlOnTintClass}
          />
        </Field>
        <Field label={t.lab}>
          <input
            name="labName"
            maxLength={120}
            defaultValue={initial?.labName ?? ""}
            className={controlOnTintClass}
          />
        </Field>
        <Field label={t.sampleId}>
          <input
            name="sampleId"
            maxLength={60}
            defaultValue={initial?.sampleId ?? ""}
            className={controlOnTintClass}
          />
        </Field>
      </div>

      <p className="text-sm text-ink-muted">{t.valuesHint}</p>
      <fieldset className="space-y-3">
        <legend className="mb-2 text-sm font-bold text-ink">{t.mainNutrients}</legend>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {SOIL_PARAMS.filter((param) => SOIL_PARAM_SPECS[param].group === "main").map(valueInput)}
        </div>
      </fieldset>
      <fieldset className="space-y-3">
        <legend className="mb-2 text-sm font-bold text-ink">{t.micronutrients}</legend>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {SOIL_PARAMS.filter((param) => SOIL_PARAM_SPECS[param].group === "micro").map(valueInput)}
        </div>
      </fieldset>

      <div className="space-y-2">
        <Field
          label={t.report}
          hint={initial?.hasReport ? `${t.reportHint} ${t.savedReport}` : t.reportHint}
        >
          <input
            name="report"
            type="file"
            accept="application/pdf,image/jpeg,image/png,image/webp"
            className={`${controlOnTintClass} file:mr-3 file:rounded-lg file:border-0 file:bg-brand-soft file:px-3 file:py-1.5 file:font-semibold file:text-brand`}
          />
        </Field>
        {initial?.hasReport ? (
          <label className="flex min-h-12 items-center gap-3 text-ink">
            <input type="checkbox" name="removeReport" value="1" className="size-5 accent-clay" />
            {t.removeReport}
          </label>
        ) : null}
        {fileError ? (
          <p role="alert" className="flex items-start gap-2 text-sm font-medium text-clay">
            <WarningCircleIcon weight="fill" className="mt-0.5 size-4 shrink-0" aria-hidden />
            {fileError}
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={busy} aria-busy={busy} className={buttonClass()}>
          {busy ? <CircleNotchIcon className="size-5 animate-spin" aria-hidden /> : null}
          {phase === "uploading" ? t.uploading : phase === "saving" ? t.saving : t.save}
        </button>
        <Link href={cancelHref} scroll={false} className={buttonClass({ variant: "secondary" })}>
          {t.cancel}
        </Link>
      </div>
    </form>
  );
}
