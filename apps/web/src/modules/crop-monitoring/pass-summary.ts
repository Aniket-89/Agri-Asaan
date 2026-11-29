// Summaries of satellite passes for the crop health screen. Pure functions.

import { ringAreaAcres } from "@/lib/maps/boundary";

import type { Observation } from "./crop-health.service";
import { healthStatus, type HealthStatus, type IndexKind } from "./indices";
import type { GridCell } from "./pixel-file";

export type ZoneKey = HealthStatus | "hidden";

// Share (0 to 1) of the field's mapped area in each health zone, by pixel
// area: edge pixels are clipped to the boundary, so they count for less.
// Null when there are no pixels to measure.
export type ZoneShares = Record<ZoneKey, number>;

export function zoneShares(kind: IndexKind, cells: readonly GridCell[]): ZoneShares | null {
  const totals: ZoneShares = { good: 0, watch: 0, stressed: 0, hidden: 0 };
  let all = 0;
  for (const cell of cells) {
    const area = ringAreaAcres(cell.ring);
    totals[cell.value === null ? "hidden" : healthStatus(kind, cell.value)] += area;
    all += area;
  }
  if (all === 0) {
    return null;
  }
  return {
    good: totals.good / all,
    watch: totals.watch / all,
    stressed: totals.stressed / all,
    hidden: totals.hidden / all,
  };
}

// For each pass with a value, how much it moved since the previous (older)
// pass with a value; null for the oldest. Cloudy passes are skipped, so a
// change always compares two real readings. `observations` is newest first.
export function passChanges(
  observations: readonly Observation[],
  kind: IndexKind
): Map<string, { change: number | null; since: Observation | null }> {
  const result = new Map<string, { change: number | null; since: Observation | null }>();
  let older: Observation | null = null;
  for (const observation of [...observations].reverse()) {
    const value = observation.values[kind];
    if (value === null) {
      continue;
    }
    const before = older?.values[kind] ?? null;
    result.set(observation.id, {
      change: before === null ? null : value - before,
      since: older,
    });
    older = observation;
  }
  return result;
}
