import { CLOUD_COLOR } from "../indices";
import type { ZoneKey, ZoneShares } from "../pass-summary";

const ZONE_ORDER: readonly ZoneKey[] = ["good", "watch", "stressed", "hidden"];

const ZONE_COLOR: Record<ZoneKey, string> = {
  good: "var(--color-leaf)",
  watch: "var(--color-sun)",
  stressed: "var(--color-clay)",
  hidden: CLOUD_COLOR,
};

// How much of the field falls in each health zone: one bar split by area,
// then each zone with its share, its rough acres and the readings it covers,
// so "38% needs a look" is concrete rather than a colour on a map.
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
      <div className="flex h-3 overflow-hidden rounded-full bg-field" aria-hidden="true">
        {zones.map((zone) => (
          <div
            key={zone}
            style={{ width: `${shares[zone] * 100}%`, backgroundColor: ZONE_COLOR[zone] }}
          />
        ))}
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {zones.map((zone) => (
          <li key={zone} className="flex items-start gap-2.5 rounded-xl bg-field/60 px-3 py-2">
            <span
              aria-hidden="true"
              className="mt-1.5 size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: ZONE_COLOR[zone] }}
            />
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-baseline justify-between gap-x-2">
                <span className="font-semibold text-ink">{labels[zone]}</span>
                <span className="font-bold text-ink tabular-nums">
                  {formatShare(shares[zone], shares[zone] * acres)}
                </span>
              </p>
              <p className="text-xs text-ink-muted">{ranges[zone]}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
