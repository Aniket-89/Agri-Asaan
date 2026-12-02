import { CLOUD_COLOR } from "../indices";
import type { ZoneKey, ZoneShares } from "../pass-summary";

const ZONE_ORDER: readonly ZoneKey[] = ["good", "watch", "stressed", "hidden"];

// Fixed health colours (ADR 0031), not the tenant's brand accent.
const ZONE_COLOR: Record<ZoneKey, string> = {
  good: "var(--health-good)",
  watch: "var(--health-watch)",
  stressed: "var(--health-poor)",
  hidden: CLOUD_COLOR,
};

// How much of the field falls in each health zone: each zone on its own row
// with a bar for its share, its rough acres and the readings it covers, so
// "38% needs a look" is concrete rather than a colour on a map.
export function HealthZones({
  shares,
  acres,
  heading,
  labels,
  ranges,
  formatShare,
}: {
  shares: ZoneShares;
  // The field's recorded area; zone acres are shares of it.
  acres: number;
  heading: string;
  labels: Record<ZoneKey, string>;
  // The readings each zone covers, e.g. "0.60 and above".
  ranges: Record<ZoneKey, string>;
  formatShare: (share: number, acres: number) => string;
}) {
  const zones = ZONE_ORDER.filter((zone) => shares[zone] >= 0.005);
  return (
    <section className="space-y-3">
      <h3 className="text-sm font-semibold text-ink">{heading}</h3>
      <ul className="space-y-3">
        {zones.map((zone) => (
          <li key={zone} className="space-y-1">
            <p className="flex flex-wrap items-baseline justify-between gap-x-2 text-sm">
              <span className="font-semibold text-ink">{labels[zone]}</span>
              <span className="text-ink-muted tabular-nums">
                {formatShare(shares[zone], shares[zone] * acres)}
              </span>
            </p>
            <div
              className="h-2 overflow-hidden rounded-full bg-field shadow-inset"
              aria-hidden="true"
            >
              <div
                className="h-full rounded-full"
                style={{ width: `${shares[zone] * 100}%`, backgroundColor: ZONE_COLOR[zone] }}
              />
            </div>
            <p className="text-xs text-ink-muted">{ranges[zone]}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
