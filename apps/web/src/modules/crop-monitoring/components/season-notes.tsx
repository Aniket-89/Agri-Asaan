import { PlantIcon, WarningIcon } from "@phosphor-icons/react/dist/ssr";

import { STEADY_COLOR, WEAK_COLOR, type CropStage, type VigourDrop } from "../pass-summary";

// A sharp fall in vigour since the previous clear pass (ADR 0038). Worded as
// a prompt to look, never as a diagnosis.
export function DropAlert({ drop, text }: { drop: VigourDrop | null; text: string }) {
  if (!drop) {
    return null;
  }
  return (
    <p
      role="status"
      className="flex items-start gap-2 rounded-control bg-sun-soft px-3 py-2 text-sm text-sun-ink"
    >
      <WarningIcon weight="bold" className="mt-0.5 size-4 shrink-0" aria-hidden />
      {text}
    </p>
  );
}

// Days since sowing and whether the crop is greening up, steady or
// declining.
export function CropStageNote({
  stage,
  title,
  daysText,
  trendText,
  noSowingText,
}: {
  stage: CropStage;
  title: string;
  daysText: string | null;
  trendText: string | null;
  noSowingText: string | null;
}) {
  if (stage.daysSinceSowing === null && stage.trend === null) {
    return null;
  }
  return (
    <div className="flex items-start gap-3 rounded-control bg-field px-3 py-2.5">
      <PlantIcon className="mt-0.5 size-5 shrink-0 text-leaf" aria-hidden />
      <div className="min-w-0 text-sm">
        <p className="font-semibold text-ink">{title}</p>
        {daysText ? <p className="text-ink">{daysText}</p> : null}
        {trendText ? <p className="text-ink-muted">{trendText}</p> : null}
        {noSowingText ? <p className="text-xs text-ink-muted">{noSowingText}</p> : null}
      </div>
    </div>
  );
}

// Legend for the weak-patch map: two swatches.
export function PatchesLegend({ weak, rest }: { weak: string; rest: string }) {
  return (
    <div className="flex flex-wrap gap-4 text-xs text-ink-muted" aria-hidden="true">
      <span className="inline-flex items-center gap-1.5">
        <span className="size-3 rounded-sm" style={{ backgroundColor: WEAK_COLOR }} />
        {weak}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="size-3 rounded-sm" style={{ backgroundColor: STEADY_COLOR }} />
        {rest}
      </span>
    </div>
  );
}
