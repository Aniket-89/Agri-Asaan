import Link from "next/link";

import type { HealthStatus } from "../indices";
import { INDEX_SCALES, type IndexKind } from "../indices";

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

// Each reading's dot takes the colour of its health band, named in the
// legend under the chart.
const DOT_FILL: Record<HealthStatus, string> = {
  good: "var(--color-health-good)",
  watch: "var(--color-health-watch)",
  stressed: "var(--color-health-poor)",
};

// The index over recent passes, oldest on the left, on plain axes. The band
// edges are faint dashed lines, and each dot is coloured by its band. Dates
// sit under every point and the selected pass is labelled with its value.
// Cloudy passes show as hollow markers on the bottom axis, not as zero.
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

  const statuses: HealthStatus[] = ["good", "watch", "stressed"];
  const statusOf = (value: number): HealthStatus =>
    value >= good ? "good" : value >= watch ? "watch" : "stressed";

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
        {/* The axes. */}
        <path
          d={`M${LEFT} ${TOP - 6}V${plotBottom}H${WIDTH - RIGHT}`}
          fill="none"
          stroke="var(--color-ink-faint)"
          strokeWidth={1}
        />
        {[min, max].map((tick) => (
          <text
            key={tick}
            x={LEFT - 5}
            y={y(tick) + 3}
            fontSize={11}
            textAnchor="end"
            fill="var(--color-ink-muted)"
          >
            {formatValue(tick)}
          </text>
        ))}
        {[good, watch].map((threshold) => (
          <g key={threshold}>
            <line
              x1={LEFT}
              x2={WIDTH - RIGHT}
              y1={y(threshold)}
              y2={y(threshold)}
              stroke="var(--color-line)"
              strokeDasharray="3 3"
              strokeWidth={1}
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
                fill={DOT_FILL[statusOf(point.value)]}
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
        {statuses.map((status) => (
          <span key={status} className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2.5 rounded-full"
              style={{ backgroundColor: DOT_FILL[status] }}
            />
            {bandLabels[status]}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
