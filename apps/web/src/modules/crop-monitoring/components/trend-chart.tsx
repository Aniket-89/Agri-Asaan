import Link from "next/link";

import type { HealthStatus } from "../indices";
import { INDEX_SCALES, indexColor, type IndexKind } from "../indices";

export type TrendPoint = {
  id: string;
  date: string;
  // Null on a cloudy pass.
  value: number | null;
  // Where tapping the point goes (shows that pass); absent on cloudy passes.
  href?: string;
};

const SIZE = { narrow: { width: 340, height: 190 }, wide: { width: 800, height: 190 } };
const LEFT = 38;
const RIGHT = 12;
const TOP = 20;
const BOTTOM = 28;

const BAND_FILL: Record<HealthStatus, string> = {
  good: "var(--color-leaf-soft)",
  watch: "var(--color-sun-soft)",
  stressed: "var(--color-clay-soft)",
};

// The index over recent passes, oldest on the left, on top of the three
// health bands (named in the legend under it) so each reading is read
// against what it means. Dates sit
// under every point and the selected pass is labelled with its value.
// Cloudy passes show as hollow markers on the bottom edge, not as zero.
export function TrendChart({
  kind,
  points,
  selectedId,
  label,
  bandLabels,
  formatValue,
  shape,
}: {
  kind: IndexKind;
  // Oldest first.
  points: TrendPoint[];
  selectedId: string | null;
  label: string;
  bandLabels: Record<HealthStatus, string>;
  formatValue: (value: number) => string;
  // The drawing scales to its box, so words keep their size only when its
  // shape suits the box: narrow for phones, wide for desktops.
  shape: keyof typeof SIZE;
}) {
  const { width: WIDTH, height: HEIGHT } = SIZE[shape];
  const { min, max, good, watch } = INDEX_SCALES[kind];
  const plotWidth = WIDTH - LEFT - RIGHT;
  const plotBottom = HEIGHT - BOTTOM;
  const x = (index: number) =>
    LEFT + (points.length > 1 ? (index / (points.length - 1)) * plotWidth : plotWidth / 2);
  const y = (value: number) =>
    TOP + (1 - (Math.min(max, Math.max(min, value)) - min) / (max - min)) * (plotBottom - TOP);

  const bands: { status: HealthStatus; from: number; to: number }[] = [
    { status: "good", from: max, to: good },
    { status: "watch", from: good, to: watch },
    { status: "stressed", from: watch, to: min },
  ];

  const segments: string[] = [];
  let current: string[] = [];
  points.forEach((point, index) => {
    if (point.value === null) {
      if (current.length > 1) {
        segments.push(current.join(" "));
      }
      current = [];
      return;
    }
    current.push(`${x(index).toFixed(1)},${y(point.value).toFixed(1)}`);
  });
  if (current.length > 1) {
    segments.push(current.join(" "));
  }

  // On a phone, eight dates side by side crowd; label every other one then,
  // always keeping the newest.
  const showDate = (index: number) =>
    shape === "wide" ||
    points.length <= 6 ||
    index === points.length - 1 ||
    (points.length - 1 - index) % 2 === 0;

  return (
    <figure className="space-y-2">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={label}
        className="h-auto w-full overflow-visible"
      >
        {bands.map((band) => (
          <g key={band.status}>
            <rect
              x={LEFT}
              y={y(band.from)}
              width={plotWidth}
              height={y(band.to) - y(band.from)}
              fill={BAND_FILL[band.status]}
            />
          </g>
        ))}
        {[good, watch].map((threshold) => (
          <g key={threshold}>
            <line
              x1={LEFT}
              x2={WIDTH - RIGHT}
              y1={y(threshold)}
              y2={y(threshold)}
              stroke="var(--color-ink-faint)"
              strokeDasharray="3 3"
              strokeWidth={0.8}
            />
            <text
              x={LEFT - 5}
              y={y(threshold) + 3}
              fontSize={11}
              textAnchor="end"
              fill="var(--color-ink-muted)"
            >
              {formatValue(threshold)}
            </text>
          </g>
        ))}

        {segments.map((line) => (
          <polyline
            key={line}
            points={line}
            fill="none"
            stroke="var(--color-ink)"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ))}

        {points.map((point, index) => {
          const selected = point.id === selectedId;
          const date =
            showDate(index) || selected ? (
              <text
                x={x(index)}
                y={HEIGHT - 8}
                fontSize={11}
                textAnchor="middle"
                fontWeight={selected ? 700 : 400}
                fill={selected ? "var(--color-ink)" : "var(--color-ink-muted)"}
              >
                {point.date}
              </text>
            ) : null;
          if (point.value === null) {
            return (
              <g key={point.id}>
                <circle
                  cx={x(index)}
                  cy={plotBottom}
                  r={3.5}
                  fill="var(--color-surface)"
                  stroke="var(--color-ink-faint)"
                  strokeWidth={1.5}
                />
                {date}
              </g>
            );
          }
          const marker = (
            <>
              {selected ? (
                <>
                  <circle
                    cx={x(index)}
                    cy={y(point.value)}
                    r={9}
                    fill="var(--color-ink)"
                    opacity={0.15}
                  />
                  <text
                    x={x(index)}
                    y={y(point.value) - 12}
                    fontSize={13}
                    fontWeight={700}
                    textAnchor="middle"
                    fill="var(--color-ink)"
                    stroke="var(--color-surface)"
                    strokeWidth={3}
                    paintOrder="stroke"
                  >
                    {formatValue(point.value)}
                  </text>
                </>
              ) : null}
              <circle
                cx={x(index)}
                cy={y(point.value)}
                r={selected ? 6 : 4.5}
                fill={indexColor(kind, point.value)}
                stroke="var(--color-ink)"
                strokeWidth={1.5}
              />
            </>
          );
          return (
            <g key={point.id}>
              {point.href && !selected ? (
                <Link
                  href={point.href}
                  scroll={false}
                  aria-label={`${point.date}: ${formatValue(point.value)}`}
                >
                  {/* A larger invisible target, for fingers. */}
                  <circle cx={x(index)} cy={y(point.value)} r={14} fill="transparent" />
                  {marker}
                </Link>
              ) : (
                marker
              )}
              {date}
            </g>
          );
        })}
      </svg>
      <figcaption className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
        {bands.map((band) => (
          <span key={band.status} className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-3 rounded-sm"
              style={{ backgroundColor: BAND_FILL[band.status] }}
            />
            {bandLabels[band.status]}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
