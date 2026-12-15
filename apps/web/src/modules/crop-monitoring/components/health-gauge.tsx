import { CLOUD_COLOR } from "../indices";
import type { ZoneKey } from "../pass-summary";

const RADIUS = 84;
const STROKE = 18;
// Of the arc's 100 units, left blank between two parts.
const GAP = 1.6;

// Fixed health colours (ADR 0031), not the tenant's brand accent.
const COLOR: Record<ZoneKey, string> = {
  good: "var(--health-good)",
  watch: "var(--health-watch)",
  stressed: "var(--health-poor)",
  hidden: CLOUD_COLOR,
};

export type GaugePart = {
  key: ZoneKey;
  // Any unit: fields on Home, share of the area on the field page.
  amount: number;
  label: string;
  // The amount in words.
  text: string;
};

// How much looks healthy, as a half circle split by amount. The list under
// it names every part, so colour is never the only cue.
export function HealthGauge({
  parts,
  value,
  caption,
}: {
  parts: GaugePart[];
  value: string;
  caption: string;
}) {
  const total = parts.reduce((sum, part) => sum + part.amount, 0);
  const drawn = parts.filter((part) => part.amount > 0);
  const room = 100 - GAP * (drawn.length - 1);
  const width = (RADIUS + STROKE / 2) * 2;
  const mid = width / 2;
  const arc = `M ${STROKE / 2} ${mid} A ${RADIUS} ${RADIUS} 0 0 1 ${width - STROKE / 2} ${mid}`;

  return (
    <div className="flex flex-1 flex-col">
      <div className="relative m-auto w-full max-w-[240px]">
        <svg viewBox={`0 0 ${width} ${mid}`} aria-hidden className="block w-full" fill="none">
          {drawn.map((part, index) => {
            const start = drawn
              .slice(0, index)
              .reduce((sum, before) => sum + (before.amount / total) * room + GAP, 0);
            return (
              <path
                key={part.key}
                d={arc}
                pathLength={100}
                stroke={COLOR[part.key]}
                strokeWidth={STROKE}
                strokeDasharray={`${(part.amount / total) * room} 200`}
                strokeDashoffset={-start}
              />
            );
          })}
        </svg>
        <p className="absolute inset-x-0 bottom-0 text-center">
          <span className="block text-[26px] leading-none font-normal tracking-tight text-ink tabular-nums">
            {value}
          </span>{" "}
          <span className="mt-1.5 block text-[12.5px] leading-tight text-ink-muted">{caption}</span>
        </p>
      </div>
      <dl className="mt-5 space-y-2 text-[13px]">
        {parts.map((part) => (
          <div key={part.key} className="flex items-center gap-2.5">
            <span
              aria-hidden
              className="size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: COLOR[part.key] }}
            />
            <dt className="flex-1 text-ink">{part.label}</dt>
            <dd className="font-semibold text-ink tabular-nums">{part.text}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
