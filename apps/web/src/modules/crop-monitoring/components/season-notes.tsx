import { WarningIcon } from "@phosphor-icons/react/dist/ssr";

import { STEADY_COLOR, WEAK_COLOR, type VigourDrop } from "../pass-summary";

// A sharp fall in vigour since the previous clear pass (ADR 0038). Worded as
// a prompt to look, never as a diagnosis.
export function DropAlert({ drop, text }: { drop: VigourDrop | null; text: string }) {
  if (!drop) {
    return null;
  }
  return (
    <p
      role="status"
      className="flex items-start gap-2.5 rounded-control bg-ember-soft px-3.5 py-2.5 text-sm font-medium text-ember-ink"
    >
      <WarningIcon weight="fill" className="mt-0.5 size-4 shrink-0 text-ember" aria-hidden />
      {text}
    </p>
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
