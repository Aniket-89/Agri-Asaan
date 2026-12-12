import { z } from "zod";

import type { LngLat } from "@/lib/maps/boundary";

import { CLOUD_COLOR, type IndexKind } from "./indices";

// One 10 m Sentinel-2 pixel, clipped to the field boundary and converted to
// longitude/latitude by the satellite worker (ADR 0026). Values are null
// where the pixel was hidden by cloud, shadow or missing data.
//
// Version 1 files carry NDVI, NDRE and NDMI only; version 2 (processing
// v4, ADR 0038) adds six more indices and a display colour.
const indexValue = z.number().min(-1).max(1).nullable();
const ratioValue = z.number().min(-1).max(10).nullable();
const channel = z.number().int().min(0).max(255);
const cellSchema = z.object({
  ring: z
    .array(z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]))
    .min(4)
    .max(64),
  ndvi: indexValue,
  ndre: indexValue,
  ndmi: indexValue,
  evi2: indexValue.default(null),
  msavi2: indexValue.default(null),
  gndvi: indexValue.default(null),
  cire: ratioValue.default(null),
  ndwi: indexValue.default(null),
  nbr: indexValue.default(null),
  rgb: z.tuple([channel, channel, channel]).nullable().default(null),
});
const pixelFileSchema = z.object({
  version: z.union([z.literal(1), z.literal(2)]),
  observedAt: z.string(),
  cells: z.array(cellSchema).max(50_000),
});

export type PixelCell = z.infer<typeof cellSchema>;

// A cell to draw; null value = hidden by cloud. `color` overrides the
// index colour (the photo and weak-patch views).
export type GridCell = { ring: LngLat[]; value: number | null; color?: string };

// The worker's file, or null when it is not a well-formed pixel file.
export function parsePixelFile(value: unknown): PixelCell[] | null {
  const parsed = pixelFileSchema.safeParse(value);
  return parsed.success ? parsed.data.cells : null;
}

export function cellsFor(kind: IndexKind, cells: readonly PixelCell[]): GridCell[] {
  return cells.map((cell) => ({ ring: cell.ring, value: cell[kind] }));
}

// Whether the file has a reading for this index (version 1 files lack the
// newer ones).
export function hasIndex(kind: IndexKind, cells: readonly PixelCell[]): boolean {
  return cells.some((cell) => cell[kind] !== null);
}

// The field as the satellite saw it. Pixels from older files without a
// colour are grey.
export function photoCells(cells: readonly PixelCell[]): GridCell[] {
  return cells.map((cell) => ({
    ring: cell.ring,
    value: null,
    color: cell.rgb ? `rgb(${cell.rgb.join(" ")})` : CLOUD_COLOR,
  }));
}
