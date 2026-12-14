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

// How much of the field falls in each health zone: one bar split by share,
// then each zone with its rough acres and the readings it covers, so "38%
// needs a look" is concrete rather than a colour on a map.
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
      <h3 className="text-[13px] font-semibold text-olive-950">{heading}</h3>
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
        {zones.map((zone) => (
          <span
            key={zone}
            style={{ flexGrow: shares[zone], backgroundColor: ZONE_COLOR[zone] }}
            className="min-w-1 basis-0"
          />
        ))}
      </div>
      <ul className="space-y-2">
        {zones.map((zone) => (
          <li key={zone} className="flex items-baseline gap-2 text-[13px]">
            <span
              aria-hidden="true"
              className="size-2.5 shrink-0 rounded-[3px]"
              style={{ backgroundColor: ZONE_COLOR[zone] }}
            />
            <span className="min-w-0 flex-1">
              <span className="block font-medium text-ink">{labels[zone]}</span>
              <span className="block text-xs text-ink-faint">{ranges[zone]}</span>
            </span>
            <span className="shrink-0 text-ink-muted tabular-nums">
              {formatShare(shares[zone], shares[zone] * acres)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
