import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database.types";

import { INDEX_KINDS, type IndexKind } from "./indices";
import * as repository from "./observation.repository";
import { cropWatch, fieldCounts, type FieldCounts, type WatchedField } from "./pass-summary";
import { parsePixelFile, type PixelCell } from "./pixel-file";

export type CropHealthContext = {
  supabase: SupabaseClient<Database>;
  organizationId: string;
};

export type ObservationQuality = "good" | "partly_cloudy" | "cloudy";
export type ObservationSource = "sentinel-2-l2a";

export type Observation = {
  id: string;
  observedAt: string;
  source: ObservationSource;
  processingVersion: string;
  cloudCoverPct: number;
  quality: ObservationQuality;
  // Null on cloudy passes, and for indices added after the pass was
  // processed (ADR 0038).
  values: Record<IndexKind, number | null>;
  // Per-pixel file in Storage; null on cloudy passes.
  rasterPath: string | null;
};

export type FieldHealth = {
  // Newest first, at most PASSES_PER_FIELD.
  observations: Observation[];
  // The newest pass with usable values, or null.
  latestClear: Observation | null;
};

const QUALITIES: readonly ObservationQuality[] = ["good", "partly_cloudy", "cloudy"];
const SOURCES: readonly ObservationSource[] = ["sentinel-2-l2a"];

const toNumber = (value: number | null) => (value === null ? null : Number(value));

// Whether a reading was cut to the field's current boundary. After a redraw
// the old readings cover the wrong shape, so the field waits for a re-scan.
export function isCurrentBoundary(
  boundaryAt: string | null,
  fieldBoundaryAt: string | null
): boolean {
  if (boundaryAt === null || fieldBoundaryAt === null) {
    return false;
  }
  return new Date(boundaryAt).getTime() === new Date(fieldBoundaryAt).getTime();
}

type PassRow = {
  field_id: string;
  observed_at: string;
  source: string;
  processing_version: string;
  quality: string;
  boundary_at: string | null;
  field: { boundary_updated_at: string | null };
};

// One row per pass and field, newest pass first: readings of an earlier
// boundary are dropped and the newest processing version wins.
export function currentPasses<T extends PassRow>(data: readonly T[]): T[] {
  const rank = (version: string) =>
    (repository.PROCESSING_VERSIONS as readonly string[]).indexOf(version);
  const passes = new Map<string, T>();
  for (const row of data) {
    if (
      !QUALITIES.includes(row.quality as ObservationQuality) ||
      !SOURCES.includes(row.source as ObservationSource) ||
      !isCurrentBoundary(row.boundary_at, row.field.boundary_updated_at)
    ) {
      continue;
    }
    const key = `${row.field_id}|${new Date(row.observed_at).getTime()}`;
    const kept = passes.get(key);
    if (!kept || rank(row.processing_version) < rank(kept.processing_version)) {
      passes.set(key, row);
    }
  }
  return [...passes.values()].sort((a, b) => Date.parse(b.observed_at) - Date.parse(a.observed_at));
}

// Crop health of each field, keyed by field id. Fields without observations
// are absent.
export async function listFieldHealth(
  context: CropHealthContext,
  fieldIds: string[]
): Promise<Map<string, FieldHealth>> {
  const health = new Map<string, FieldHealth>();
  if (fieldIds.length === 0) {
    return health;
  }
  const { data, error } = await repository.listObservations(
    context.supabase,
    context.organizationId,
    fieldIds
  );
  if (error) {
    throw new Error("Unable to load crop health.");
  }
  const rows = currentPasses(data);
  for (const row of rows) {
    const entry = health.get(row.field_id) ?? { observations: [], latestClear: null };
    if (entry.observations.length >= repository.PASSES_PER_FIELD) {
      continue;
    }
    const means: Record<IndexKind, number | null> = {
      ndvi: row.ndvi_mean,
      ndre: row.ndre_mean,
      ndmi: row.ndmi_mean,
      evi2: row.evi2_mean,
      msavi2: row.msavi2_mean,
      gndvi: row.gndvi_mean,
      cire: row.cire_mean,
      ndwi: row.ndwi_mean,
      nbr: row.nbr_mean,
    };
    const observation: Observation = {
      id: row.id,
      observedAt: row.observed_at,
      source: row.source as ObservationSource,
      processingVersion: row.processing_version,
      cloudCoverPct: Number(row.cloud_cover_pct),
      quality: row.quality as ObservationQuality,
      values: Object.fromEntries(
        INDEX_KINDS.map((kind) => [kind, toNumber(means[kind])])
      ) as Record<IndexKind, number | null>,
      rasterPath: row.raster_path,
    };
    entry.observations.push(observation);
    if (!entry.latestClear && observation.quality !== "cloudy") {
      entry.latestClear = observation;
    }
    health.set(row.field_id, entry);
  }
  return health;
}

// Readings older than this say little about the crop today.
export const WATCH_WINDOW_DAYS = 30;

export type WatchPass = {
  observedAt: string;
  values: { ndvi: number | null };
  rasterPath: string | null;
};

export type CropWatch = {
  // Fields with a usable reading in the window.
  readCount: number;
  counts: FieldCounts;
  watched: WatchedField<WatchPass>[];
};

// Fields across the caller's area whose latest reading is worth a look.
export async function loadCropWatch(context: CropHealthContext, now: Date): Promise<CropWatch> {
  const since = new Date(now.getTime() - WATCH_WINDOW_DAYS * 86_400_000).toISOString();
  const { data, error } = await repository.listRecentVigour(
    context.supabase,
    context.organizationId,
    since
  );
  if (error) {
    throw new Error("Unable to load the crop watch list.");
  }
  const passes = new Map<string, WatchPass[]>();
  for (const row of currentPasses(data)) {
    const pass = {
      observedAt: row.observed_at,
      values: { ndvi: toNumber(row.ndvi_mean) },
      rasterPath: row.raster_path,
    };
    passes.set(row.field_id, [...(passes.get(row.field_id) ?? []), pass]);
  }
  const watched = cropWatch(passes);
  return { readCount: passes.size, counts: fieldCounts(passes.size, watched), watched };
}

export type ScanStatus = { lastCheckedAt: string; lastError: string | null };

// When the satellite worker last looked at the field, or null if never.
export async function getScanStatus(
  context: CropHealthContext,
  fieldId: string
): Promise<ScanStatus | null> {
  const { data, error } = await repository.getScanStatus(
    context.supabase,
    context.organizationId,
    fieldId
  );
  if (error) {
    throw new Error("Unable to load the scan status.");
  }
  return data ? { lastCheckedAt: data.last_checked_at, lastError: data.last_error } : null;
}

// The pass's real 10 m pixels, or null when the pass has none or the file
// cannot be read; screens then show the field averages without a map.
export async function loadPixelCells(
  context: CropHealthContext,
  observation: Pick<Observation, "rasterPath">
): Promise<PixelCell[] | null> {
  if (!observation.rasterPath) {
    return null;
  }
  const { data, error } = await repository.downloadPixelFile(
    context.supabase,
    observation.rasterPath
  );
  if (error || !data) {
    return null;
  }
  try {
    return parsePixelFile(JSON.parse(await data.text()));
  } catch {
    return null;
  }
}
