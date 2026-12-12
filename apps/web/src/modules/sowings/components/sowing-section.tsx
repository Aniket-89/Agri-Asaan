import { PlantIcon } from "@phosphor-icons/react/dist/ssr";

import { controlClass } from "@/components/ui";
import type { Dictionary } from "@/lib/i18n";

import { SowingFields } from "./sowing-fields";

// The optional "Sowing details" section of the add-field form (ADR 0033),
// folded so adding a field stays short. Uses the crop chosen for the field.
export function SowingSection({
  sowingId,
  today,
  t,
}: {
  sowingId: string;
  today: string;
  t: Dictionary["sowings"];
}) {
  return (
    <details className="group rounded-control bg-surface shadow-soft">
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 font-semibold text-ink [&::-webkit-details-marker]:hidden">
        <PlantIcon className="size-5 text-brand" aria-hidden />
        {t.addSection}
      </summary>
      <div className="grid gap-4 p-4 pt-1 sm:grid-cols-2">
        <p className="text-sm text-ink-muted sm:col-span-2">{t.addSectionHint}</p>
        <SowingFields
          sowingId={sowingId}
          today={today}
          required={false}
          controlClass={controlClass}
          t={t}
        />
      </div>
    </details>
  );
}
