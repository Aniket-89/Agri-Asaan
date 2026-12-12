// Summaries of satellite passes for the crop health screen. Pure functions.

import { ringAreaAcres } from "@/lib/maps/boundary";

import type { Observation } from "./crop-health.service";
import { healthStatus, type HealthStatus, type IndexKind } from "./indices";
import type { GridCell, PixelCell } from "./pixel-file";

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

// Weak patches: pixels clearly below the field's own typical vigour (NDVI
// more than WEAK_BELOW_MEDIAN under the field's median). Relative to the
// field, so it works for any crop and stage; the patches are where a closer
// look, or a targeted spray, is most useful (ADR 0038).
export const WEAK_BELOW_MEDIAN = 0.1;
const MIN_VISIBLE_CELLS = 4;
export const WEAK_COLOR = "#c0392b";
export const STEADY_COLOR = "#cfe3c4";

export type WeakPatches = {
  // Share (0 to 1) of the visible field area that is weak.
  share: number;
  cells: GridCell[];
};

export function weakPatches(cells: readonly PixelCell[]): WeakPatches | null {
  const visible = cells.filter((cell) => cell.ndvi !== null);
  if (visible.length < MIN_VISIBLE_CELLS) {
    return null;
  }
  const sorted = visible.map((cell) => cell.ndvi as number).sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const median =
    sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle];
  const threshold = median - WEAK_BELOW_MEDIAN;
  let weakArea = 0;
  let visibleArea = 0;
  const drawn = cells.map((cell): GridCell => {
    if (cell.ndvi === null) {
      return { ring: cell.ring, value: null };
    }
    const area = ringAreaAcres(cell.ring);
    visibleArea += area;
    const weak = cell.ndvi < threshold;
    if (weak) {
      weakArea += area;
    }
    return { ring: cell.ring, value: cell.ndvi, color: weak ? WEAK_COLOR : STEADY_COLOR };
  });
  return { share: visibleArea === 0 ? 0 : weakArea / visibleArea, cells: drawn };
}

// A sharp fall in vigour since the previous clear pass, worth a look.
export const DROP_ALERT = 0.08;
const DROP_WINDOW_DAYS = 30;

export type VigourDrop = { drop: number; latest: Observation; since: Observation };

// The newest clear pass against the clear pass before it; null unless NDVI
// fell by at least DROP_ALERT within DROP_WINDOW_DAYS. `observations` is
// newest first.
export function vigourDrop(observations: readonly Observation[]): VigourDrop | null {
  const clear = observations.filter((pass) => pass.values.ndvi !== null);
  const [latest, since] = clear;
  if (!latest || !since) {
    return null;
  }
  const days = (Date.parse(latest.observedAt) - Date.parse(since.observedAt)) / 86_400_000;
  const drop = (since.values.ndvi as number) - (latest.values.ndvi as number);
  return days <= DROP_WINDOW_DAYS && drop >= DROP_ALERT ? { drop, latest, since } : null;
}

// Where the crop is in its season, from the sowing date and the NDVI trend:
// rising while it greens up, level around its peak, falling as it matures
// or is harvested. Compares the newest clear pass with the newest clear
// pass at least TREND_MIN_DAYS older.
const TREND_MIN_DAYS = 8;
const TREND_STEP = 0.03;
// A sowing older than a long season belongs to an earlier crop.
const MAX_SEASON_DAYS = 240;

export type CropTrend = "rising" | "steady" | "falling";

export type CropStage = {
  // Whole days since the recorded sowing, or null without one.
  daysSinceSowing: number | null;
  // Null with fewer than two clear passes far enough apart.
  trend: CropTrend | null;
};

export function cropStage(
  observations: readonly Observation[],
  sownOn: string | null,
  now: Date
): CropStage {
  const clear = observations.filter((pass) => pass.values.ndvi !== null);
  let trend: CropTrend | null = null;
  const latest = clear[0];
  if (latest) {
    const before = clear.find(
      (pass) =>
        (Date.parse(latest.observedAt) - Date.parse(pass.observedAt)) / 86_400_000 >= TREND_MIN_DAYS
    );
    if (before) {
      const change = (latest.values.ndvi as number) - (before.values.ndvi as number);
      trend = change > TREND_STEP ? "rising" : change < -TREND_STEP ? "falling" : "steady";
    }
  }
  const days =
    sownOn === null
      ? null
      : Math.floor((now.getTime() - Date.parse(`${sownOn}T00:00:00+05:30`)) / 86_400_000);
  const daysSinceSowing = days === null || days < 0 || days > MAX_SEASON_DAYS ? null : days;
  return { daysSinceSowing, trend };
}
