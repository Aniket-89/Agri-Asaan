import Link from "next/link";
import { CloudIcon } from "@phosphor-icons/react/dist/ssr";

import type { GeoPolygon } from "@/lib/maps/geo";

import type { IndexKind } from "../indices";
import type { GridCell } from "../pixel-file";
import { ChangeText } from "./change-text";
import { FieldPhoto } from "./field-photo-card";
import { GLASS } from "./glass";

export type HistoryPass = {
  id: string;
  date: string;
  // Null on a cloudy pass.
  value: number | null;
  change: number | null;
  cloudText: string;
  // This pass's pixels for the thumbnail; null when unavailable.
  cells: GridCell[] | null;
  // Shown instead of the value and change (the photo and weak-patch views).
  label?: string;
  href: string;
};

// The recent passes as a row of cards, newest on the right like a timeline.
// Each card is a photo of the ground with that pass's colours on the field,
// and its reading and the change since the one before on glass at the foot.
// Tapping a clear pass shows it above. The row is laid out right to left so a
// phone opens it scrolled to the newest pass.
export function PassHistory({
  kind,
  boundary,
  passes,
  selectedId,
  cloudyLabel,
  thumbnailLabel,
  formatValue,
}: {
  kind: IndexKind;
  boundary: GeoPolygon;
  // Newest first.
  passes: HistoryPass[];
  selectedId: string | null;
  cloudyLabel: string;
  thumbnailLabel: (date: string) => string;
  formatValue: (value: number) => string;
}) {
  return (
    <ol className="scrollbar-none -mx-4 flex flex-row-reverse gap-2.5 overflow-x-auto px-4 py-1 sm:mx-0 sm:px-1">
      {passes.map((pass) => {
        const selected = pass.id === selectedId;
        const clear = pass.value !== null;
        const body = (
          <>
            <FieldPhoto
              boundary={boundary}
              cells={clear ? pass.cells : null}
              kind={kind}
              label={thumbnailLabel(pass.date)}
              clipId={`pass-${pass.id}`}
              fill={0.5}
              middle={0.34}
              zoomOnHover={!selected && clear}
            />
            {clear ? null : (
              // A cloudy pass: the ground is shown, but veiled.
              <span
                aria-hidden
                className="absolute inset-0 flex items-start justify-center bg-white/55 pt-6 text-ink-muted"
              >
                <CloudIcon className="size-8" />
              </span>
            )}
            <span
              className={`${GLASS} relative mt-auto block rounded-[11px] px-2.5 py-1.5 text-white`}
            >
              <span className="block text-[11px] leading-tight text-white/80 tabular-nums">
                {pass.date}
              </span>
              {clear && pass.label ? (
                <span className="block text-xs leading-tight">{pass.label}</span>
              ) : clear && pass.value !== null ? (
                <span className="flex flex-wrap items-baseline gap-x-1.5 leading-tight">
                  <span className="text-[16px] tracking-tight tabular-nums">
                    {formatValue(pass.value)}
                  </span>
                  {pass.change !== null ? (
                    <ChangeText change={pass.change} formatValue={formatValue} small onDark />
                  ) : null}
                </span>
              ) : (
                <span className="block text-xs leading-tight">
                  {cloudyLabel}
                  <span className="block text-[11px] text-white/75">{pass.cloudText}</span>
                </span>
              )}
            </span>
          </>
        );
        const base =
          "group relative flex h-36 w-full flex-col overflow-hidden rounded-[14px] bg-olive-800 p-1.5 text-left";
        return (
          <li key={pass.id} className="flex min-w-[120px] flex-1">
            {clear && !selected ? (
              <Link href={pass.href} scroll={false} className={base}>
                {body}
              </Link>
            ) : (
              <div
                aria-current={selected ? "true" : undefined}
                className={`${base} ${selected ? "ring-3 ring-olive-950 ring-offset-2 ring-offset-surface" : ""}`}
              >
                {body}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
