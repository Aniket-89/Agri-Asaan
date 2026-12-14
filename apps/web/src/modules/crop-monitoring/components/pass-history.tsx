import Link from "next/link";
import { CloudIcon } from "@phosphor-icons/react/dist/ssr";

import type { GeoPolygon } from "@/lib/maps/geo";

import type { IndexKind } from "../indices";
import type { GridCell } from "../pixel-file";
import { ChangeText } from "./change-text";
import { IndexHeatmap } from "./index-heatmap";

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

// The recent passes as a row of cards, newest on the right like a timeline,
// each with a thumbnail of the field, its reading and the change since the
// reading before. Tapping a clear pass shows it above. The row is laid out
// right to left so a phone opens it scrolled to the newest pass. With
// `wrap`, desktops show every pass at once, four to a row, still reading
// oldest to newest.
export function PassHistory({
  kind,
  boundary,
  passes,
  selectedId,
  cloudyLabel,
  thumbnailLabel,
  formatValue,
  wrap,
}: {
  kind: IndexKind;
  boundary: GeoPolygon;
  // Newest first.
  passes: HistoryPass[];
  selectedId: string | null;
  cloudyLabel: string;
  thumbnailLabel: (date: string) => string;
  formatValue: (value: number) => string;
  wrap: boolean;
}) {
  return (
    <ol
      className={`-mx-1 flex flex-row-reverse gap-2 overflow-x-auto px-1 pt-1 pb-2 ${
        wrap ? "lg:flex-wrap-reverse lg:overflow-visible" : ""
      }`}
    >
      {passes.map((pass) => {
        const selected = pass.id === selectedId;
        const body = (
          <>
            <div className="mx-auto w-16">
              {pass.value !== null && pass.cells ? (
                <IndexHeatmap
                  boundary={boundary}
                  cells={pass.cells}
                  kind={kind}
                  label={thumbnailLabel(pass.date)}
                  size={64}
                  clipId={`pass-${pass.id}`}
                />
              ) : (
                <div className="flex aspect-square items-center justify-center text-ink-faint">
                  <CloudIcon className="size-8" aria-hidden />
                </div>
              )}
            </div>
            <p className="text-xs text-ink-muted">{pass.date}</p>
            {pass.value !== null && pass.label ? (
              <p className="text-xs leading-tight text-ink">{pass.label}</p>
            ) : pass.value !== null ? (
              <p className="leading-tight">
                <span className="font-semibold text-ink tabular-nums">
                  {formatValue(pass.value)}
                </span>{" "}
                {pass.change !== null ? (
                  <ChangeText change={pass.change} formatValue={formatValue} small />
                ) : null}
              </p>
            ) : (
              <p className="text-xs leading-tight text-ink-muted">
                {cloudyLabel}
                <br />
                {pass.cloudText}
              </p>
            )}
          </>
        );
        const base =
          "flex w-full flex-col gap-1 rounded-control border p-2.5 text-left transition-colors";
        return (
          <li
            key={pass.id}
            className={`flex w-28 shrink-0 ${wrap ? "lg:w-[calc((100%-1.5rem)/4)]" : ""}`}
          >
            {pass.value !== null && !selected ? (
              <Link
                href={pass.href}
                scroll={false}
                className={`${base} border-line hover:border-olive-300 hover:bg-olive-50`}
              >
                {body}
              </Link>
            ) : (
              <div
                aria-current={selected ? "true" : undefined}
                className={`${base} ${
                  selected
                    ? "border-olive-600 bg-olive-100 ring-1 ring-olive-600"
                    : "border-transparent bg-canvas/60"
                }`}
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
