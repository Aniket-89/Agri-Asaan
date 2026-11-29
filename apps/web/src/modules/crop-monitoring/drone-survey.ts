// Multispectral drone survey (pilot demo, ADR 0028): turns the bands of a
// drone GeoTIFF into a vegetation index per pixel. Pure functions only; the
// file is read in the browser and nothing is stored.

import type { GeoPolygon } from "@/lib/maps/geo";

import { healthStatus, indexColor, INDEX_SCALES, type HealthStatus } from "./indices";

export type DroneIndex = "ndvi" | "ndre";
export const DRONE_INDICES: readonly DroneIndex[] = ["ndvi", "ndre"];

// Where each band sits in a camera's files (0-based).
export type CameraPreset = {
  id: "micasense" | "sequoia";
  bandCount: number;
  red: number;
  redEdge: number;
  nir: number;
};

export const CAMERA_PRESETS: readonly CameraPreset[] = [
  // MicaSense RedEdge-MX and DJI P4 Multispectral: Blue, Green, Red, Red edge, NIR.
  { id: "micasense", bandCount: 5, red: 2, redEdge: 3, nir: 4 },
  // Parrot Sequoia: Green, Red, Red edge, NIR.
  { id: "sequoia", bandCount: 4, red: 1, redEdge: 2, nir: 3 },
];

// The preset matching a file's band count, or null when none fits.
export function presetForBands(bandCount: number): CameraPreset | null {
  return CAMERA_PRESETS.find((preset) => preset.bandCount === bandCount) ?? null;
}

type Band = ArrayLike<number>;

// The index for every pixel; NaN where the pixel has no data (both bands 0).
export function computeIndex(
  kind: DroneIndex,
  bands: readonly Band[],
  preset: CameraPreset
): Float32Array {
  const low = bands[kind === "ndvi" ? preset.red : preset.redEdge];
  const nir = bands[preset.nir];
  const result = new Float32Array(nir.length);
  for (let index = 0; index < nir.length; index++) {
    const sum = nir[index] + low[index];
    result[index] = sum === 0 ? Number.NaN : (nir[index] - low[index]) / sum;
  }
  return result;
}

// Whether each pixel lies inside the field boundary, with the image
// stretched over the boundary's bounding box (the demo lines any image up
// with the open field). `ring` is [lng, lat] pairs.
export function insideMask(
  ring: readonly [number, number][],
  width: number,
  height: number
): Uint8Array {
  const lngs = ring.map(([lng]) => lng);
  const lats = ring.map(([, lat]) => lat);
  const west = Math.min(...lngs);
  const east = Math.max(...lngs);
  const south = Math.min(...lats);
  const north = Math.max(...lats);
  const mask = new Uint8Array(width * height);
  for (let row = 0; row < height; row++) {
    const lat = north - ((row + 0.5) / height) * (north - south);
    for (let col = 0; col < width; col++) {
      const lng = west + ((col + 0.5) / width) * (east - west);
      mask[row * width + col] = pointInRing(lng, lat, ring) ? 1 : 0;
    }
  }
  return mask;
}

function pointInRing(lng: number, lat: number, ring: readonly [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

export type SurveySummary = {
  mean: number | null;
  // Share (0 to 1) of the field's pixels in each zone.
  shares: Record<HealthStatus | "hidden", number>;
};

export function summarize(kind: DroneIndex, values: Float32Array, mask: Uint8Array): SurveySummary {
  const counts = { good: 0, watch: 0, stressed: 0, hidden: 0 };
  let total = 0;
  let sum = 0;
  let valid = 0;
  for (let index = 0; index < values.length; index++) {
    if (!mask[index]) {
      continue;
    }
    total++;
    const value = values[index];
    if (Number.isNaN(value)) {
      counts.hidden++;
      continue;
    }
    counts[healthStatus(kind, value)]++;
    sum += value;
    valid++;
  }
  const share = (count: number) => (total === 0 ? 0 : count / total);
  return {
    mean: valid === 0 ? null : sum / valid,
    shares: {
      good: share(counts.good),
      watch: share(counts.watch),
      stressed: share(counts.stressed),
      hidden: share(counts.hidden),
    },
  };
}

export type Direction = "nw" | "n" | "ne" | "w" | "center" | "e" | "sw" | "s" | "se";

const DIRECTIONS: readonly Direction[][] = [
  ["nw", "n", "ne"],
  ["w", "center", "e"],
  ["sw", "s", "se"],
];

export type Hotspot = { direction: Direction; mean: number; share: number };

// The weakest parts of the field: the image is cut into a grid of blocks
// and blocks averaging below the "good" (healthy) threshold are reported, worst
// first, with where they are (north up) and how much of the field they
// cover. At most `limit`, one per direction.
export function findHotspots(
  kind: DroneIndex,
  values: Float32Array,
  mask: Uint8Array,
  width: number,
  height: number,
  { grid = 12, limit = 3 }: { grid?: number; limit?: number } = {}
): Hotspot[] {
  const { good } = INDEX_SCALES[kind];
  const inField = mask.reduce((count, inside) => count + inside, 0);
  const blocks: { row: number; col: number; mean: number; count: number }[] = [];
  for (let blockRow = 0; blockRow < grid; blockRow++) {
    for (let blockCol = 0; blockCol < grid; blockCol++) {
      let sum = 0;
      let count = 0;
      const rowStart = Math.floor((blockRow * height) / grid);
      const rowEnd = Math.floor(((blockRow + 1) * height) / grid);
      const colStart = Math.floor((blockCol * width) / grid);
      const colEnd = Math.floor(((blockCol + 1) * width) / grid);
      for (let row = rowStart; row < rowEnd; row++) {
        for (let col = colStart; col < colEnd; col++) {
          const index = row * width + col;
          if (mask[index] && !Number.isNaN(values[index])) {
            sum += values[index];
            count++;
          }
        }
      }
      if (count > 0 && sum / count < good) {
        blocks.push({
          row: (blockRow + 0.5) / grid,
          col: (blockCol + 0.5) / grid,
          mean: sum / count,
          count,
        });
      }
    }
  }
  const byDirection = new Map<Direction, Hotspot & { worst: number }>();
  for (const block of blocks) {
    const direction =
      DIRECTIONS[Math.min(2, Math.floor(block.row * 3))][Math.min(2, Math.floor(block.col * 3))];
    const entry = byDirection.get(direction);
    const share = inField === 0 ? 0 : block.count / inField;
    if (entry) {
      const total = entry.share + share;
      entry.mean = (entry.mean * entry.share + block.mean * share) / total;
      entry.share = total;
      entry.worst = Math.min(entry.worst, block.mean);
    } else {
      byDirection.set(direction, { direction, mean: block.mean, share, worst: block.mean });
    }
  }
  return [...byDirection.values()]
    .sort((a, b) => a.worst - b.worst)
    .slice(0, limit)
    .map(({ direction, mean, share }) => ({ direction, mean, share }));
}

// RGBA pixels for a canvas: the index colour inside the field, clear
// outside it, grey where there is no data.
export function colorize(
  kind: DroneIndex,
  values: Float32Array,
  mask: Uint8Array
): Uint8ClampedArray<ArrayBuffer> {
  const { min, max } = INDEX_SCALES[kind];
  // A 256-step colour table: far faster than a colour per pixel.
  const table = Array.from({ length: 256 }, (_, step) =>
    hexToRgb(indexColor(kind, min + ((max - min) * step) / 255))
  );
  const nodata = hexToRgb(indexColor(kind, null));
  const rgba = new Uint8ClampedArray(values.length * 4);
  for (let index = 0; index < values.length; index++) {
    if (!mask[index]) {
      continue;
    }
    const value = values[index];
    const [r, g, b] = Number.isNaN(value)
      ? nodata
      : table[Math.round(Math.min(1, Math.max(0, (value - min) / (max - min))) * 255)];
    rgba.set([r, g, b, 255], index * 4);
  }
  return rgba;
}

function hexToRgb(hex: string): [number, number, number] {
  const number = Number.parseInt(hex.slice(1), 16);
  return [(number >> 16) & 255, (number >> 8) & 255, number & 255];
}

// Ground size of a pixel in metres, from the file's pixel size: degrees for
// a geographic (lat/lng) file, metres for a projected one.
export function pixelSizeMetres(resolution: number, latitude: number): number {
  const size = Math.abs(resolution);
  return size < 0.01 ? size * 111_320 * Math.cos((latitude * Math.PI) / 180) : size;
}

const SQUARE_METRES_PER_ACRE = 4046.8564224;

// A square of the field's recorded area centred on its pin: where the demo
// lays the drone image when only the pin is known (a pilot's job carries the
// field's pin and acres, not its boundary).
export function squareAroundPin(latitude: number, longitude: number, acres: number): GeoPolygon {
  const half = Math.sqrt(Math.max(acres, 0.01) * SQUARE_METRES_PER_ACRE) / 2;
  const dLat = half / 111_320;
  const dLng = half / (111_320 * Math.cos((latitude * Math.PI) / 180));
  return {
    type: "Polygon",
    coordinates: [
      [
        [longitude - dLng, latitude - dLat],
        [longitude + dLng, latitude - dLat],
        [longitude + dLng, latitude + dLat],
        [longitude - dLng, latitude + dLat],
        [longitude - dLng, latitude - dLat],
      ],
    ],
  };
}
