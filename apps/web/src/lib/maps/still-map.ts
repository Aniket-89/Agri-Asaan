import { SATELLITE_MAX_ZOOM } from "./basemap";
import type { LngLat } from "./boundary";

// Geometry for a still satellite picture of a field: which map tiles cover a
// box centred on it, and where a coordinate falls in that box. Pure maths
// (Web Mercator), so a picture renders on the server without a map library.

const TILE = 256;
// A tiny field is not blown up beyond this.
const MAX_SCALE = TILE * 2 ** 19;

export type StillTile = { url: string; x: number; y: number; size: number };

export type StillMap = {
  tiles: StillTile[];
  project: (point: LngLat) => [number, number];
};

// Longitude and latitude on a 0 to 1 world square, y downwards.
function toWorld([lng, lat]: LngLat): [number, number] {
  const sine = Math.sin((lat * Math.PI) / 180);
  return [(lng + 180) / 360, 0.5 - Math.log((1 + sine) / (1 - sine)) / (4 * Math.PI)];
}

// `fill` is the largest share of the box the field may take, and `middle` how
// far down the box its centre sits, so that it clears whatever is laid over
// the edges.
export function stillMap(
  ring: readonly LngLat[],
  tileUrl: string,
  {
    width,
    height,
    fill = 0.5,
    middle = 0.5,
  }: { width: number; height: number; fill?: number; middle?: number }
): StillMap {
  const points = ring.map(toWorld);
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const [west, east] = [Math.min(...xs), Math.max(...xs)];
  const [north, south] = [Math.min(...ys), Math.max(...ys)];
  // Box units per world unit.
  const scale = Math.min(
    (width * fill) / (east - west || 1e-12),
    (height * fill) / (south - north || 1e-12),
    MAX_SCALE
  );
  const left = (west + east) / 2 - width / 2 / scale;
  const top = (north + south) / 2 - (height * middle) / scale;

  const zoom = Math.min(SATELLITE_MAX_ZOOM, Math.max(0, Math.round(Math.log2(scale / TILE))));
  const count = 2 ** zoom;
  const size = scale / count;
  const round = (value: number) => Number(value.toFixed(2));
  const tiles: StillTile[] = [];
  for (let row = Math.floor(top * count); row < (top + height / scale) * count; row++) {
    for (let column = Math.floor(left * count); column < (left + width / scale) * count; column++) {
      tiles.push({
        url: tileUrl
          .replace("{z}", String(zoom))
          .replace("{y}", String(row))
          .replace("{x}", String(column)),
        x: round((column / count - left) * scale),
        y: round((row / count - top) * scale),
        size: round(size),
      });
    }
  }
  return {
    tiles,
    project: (point) => {
      const [x, y] = toWorld(point);
      return [round((x - left) * scale), round((y - top) * scale)];
    },
  };
}
