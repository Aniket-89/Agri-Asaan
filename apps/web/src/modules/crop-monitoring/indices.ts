// Vegetation indices shown for a field (ADR 0025). Pure functions only.

export const INDEX_KINDS = [
  "ndvi",
  "ndre",
  "ndmi",
  "evi2",
  "msavi2",
  "gndvi",
  "cire",
  "ndwi",
  "nbr",
] as const;
export type IndexKind = (typeof INDEX_KINDS)[number];

// What the field page can show on its map: an index, the field's weak
// patches (relative to its own vigour), or the true-colour photo.
export const MAP_LAYERS = [...INDEX_KINDS, "patches", "photo"] as const;
export type MapLayer = (typeof MAP_LAYERS)[number];

// Map layers grouped by what they tell a farmer, so a phone shows a few
// plain choices instead of ten acronyms (ADR 0038).
export const LAYER_GROUPS = [
  { key: "vigour", layers: ["ndvi", "evi2", "msavi2", "patches"] },
  { key: "nitrogen", layers: ["ndre", "gndvi", "cire"] },
  { key: "water", layers: ["ndmi", "ndwi"] },
  { key: "burning", layers: ["nbr"] },
  { key: "photo", layers: ["photo"] },
] as const satisfies readonly { key: string; layers: readonly MapLayer[] }[];
export type LayerGroup = (typeof LAYER_GROUPS)[number]["key"];

export function layerGroup(layer: MapLayer): LayerGroup {
  return LAYER_GROUPS.find((group) => (group.layers as readonly MapLayer[]).includes(layer))!.key;
}

export function isIndexKind(layer: MapLayer): layer is IndexKind {
  return (INDEX_KINDS as readonly string[]).includes(layer);
}

export type HealthStatus = "good" | "watch" | "stressed";

type Scale = {
  // Values at or above `good` read as healthy, below `watch` as stressed.
  // With `lowIsGood` the order flips: at or below `good` is the good end.
  good: number;
  watch: number;
  lowIsGood?: boolean;
  // Readings that are not about crop health (water, burning) use their own
  // words for the three bands instead of healthy / watch / stressed.
  signal?: "water" | "burning";
  // Colour ramp from low to high across [min, max].
  min: number;
  max: number;
  colors: readonly string[];
  // When set, colours step instead of blending: each class colours values
  // from its `from` up to the next class, so neighbouring pixels that differ
  // by a step stand apart, as on common crop-monitoring maps.
  classes?: readonly { from: number; color: string }[];
};

// Thresholds are rough, crop-agnostic guides for a demo: real advice depends
// on crop, growth stage and season.
export const INDEX_SCALES: Record<IndexKind, Scale> = {
  // Vegetation vigour (red and near-infrared bands).
  // Brown through yellow to dark green in steps of 0.05 where crops vary
  // (0.2 to 0.8), coarser below.
  ndvi: {
    good: 0.6,
    watch: 0.4,
    min: 0,
    max: 1,
    colors: ["#7a3b10", "#e3922f", "#fbe83f", "#6db826", "#0b4f0e"],
    classes: [
      { from: -1, color: "#7a3b10" },
      { from: 0.1, color: "#a0522d" },
      { from: 0.2, color: "#c8702a" },
      { from: 0.25, color: "#e3922f" },
      { from: 0.3, color: "#f3c13a" },
      { from: 0.35, color: "#fbe83f" },
      { from: 0.4, color: "#dcec3a" },
      { from: 0.45, color: "#b6dd30" },
      { from: 0.5, color: "#8fcb2a" },
      { from: 0.55, color: "#6db826" },
      { from: 0.6, color: "#4ea321" },
      { from: 0.65, color: "#368d1c" },
      { from: 0.7, color: "#227716" },
      { from: 0.75, color: "#146312" },
      { from: 0.8, color: "#0b4f0e" },
    ],
  },
  // Chlorophyll / nitrogen (red-edge band); sits lower than NDVI.
  ndre: {
    good: 0.37,
    watch: 0.25,
    min: 0.05,
    max: 0.6,
    colors: ["#c51b7d", "#e9a3c9", "#fde0ef", "#a1d76a", "#4d9221"],
  },
  // Leaf water content (near-infrared and short-wave infrared bands).
  ndmi: {
    good: 0.25,
    watch: 0.1,
    min: -0.2,
    max: 0.5,
    colors: ["#8c510a", "#d8b365", "#f6e8c3", "#5ab4ac", "#01665e"],
  },
  // Added with processing version v4 (ADR 0038). Same rough, crop-agnostic
  // thresholds as above: guides for a demo, not agronomic advice.
  // Vigour that keeps rising in dense crops, where NDVI levels off; sits
  // lower than NDVI.
  evi2: {
    good: 0.45,
    watch: 0.25,
    min: 0,
    max: 0.8,
    colors: ["#7a3b10", "#e3922f", "#fbe83f", "#6db826", "#0b4f0e"],
  },
  // Vigour early in the season, less thrown by bare soil between plants.
  msavi2: {
    good: 0.45,
    watch: 0.25,
    min: 0,
    max: 0.8,
    colors: ["#7a3b10", "#e3922f", "#fbe83f", "#6db826", "#0b4f0e"],
  },
  // Chlorophyll from the green band; sits a little below NDVI.
  gndvi: {
    good: 0.55,
    watch: 0.4,
    min: 0.1,
    max: 0.85,
    colors: ["#c51b7d", "#e9a3c9", "#fde0ef", "#a1d76a", "#4d9221"],
  },
  // Red-edge chlorophyll index: a ratio, not bounded to 1.
  cire: {
    good: 2,
    watch: 1,
    min: 0,
    max: 5,
    colors: ["#c51b7d", "#e9a3c9", "#fde0ef", "#a1d76a", "#4d9221"],
  },
  // Open water: crops and soil read below zero, standing water above.
  ndwi: {
    good: 0,
    watch: 0.2,
    lowIsGood: true,
    signal: "water",
    min: -0.6,
    max: 0.4,
    colors: ["#a6611a", "#dfc27d", "#f5f5f5", "#80cdc1", "#0b5394"],
  },
  // Burnt ground and residue read low; green crops high.
  nbr: {
    good: 0.2,
    watch: 0,
    signal: "burning",
    min: -0.4,
    max: 0.6,
    colors: ["#3b1f12", "#b2182b", "#f4a582", "#d9f0d3", "#1b7837"],
  },
};

// Pixels hidden by cloud, shadow or missing data.
export const CLOUD_COLOR = "#cfd6d1";

export function healthStatus(kind: IndexKind, value: number): HealthStatus {
  const scale = INDEX_SCALES[kind];
  if (scale.lowIsGood) {
    if (value <= scale.good) {
      return "good";
    }
    return value <= scale.watch ? "watch" : "stressed";
  }
  if (value >= scale.good) {
    return "good";
  }
  return value >= scale.watch ? "watch" : "stressed";
}

function hexToRgb(hex: string): [number, number, number] {
  const number = Number.parseInt(hex.slice(1), 16);
  return [(number >> 16) & 255, (number >> 8) & 255, number & 255];
}

// Colour for a value: its class colour on a stepped scale, otherwise
// linearly blended between the ramp's stops; grey for a pixel with no value.
export function indexColor(kind: IndexKind, value: number | null): string {
  if (value === null) {
    return CLOUD_COLOR;
  }
  const { min, max, colors, classes } = INDEX_SCALES[kind];
  if (classes) {
    let color = classes[0].color;
    for (const step of classes) {
      if (value >= step.from) {
        color = step.color;
      }
    }
    return color;
  }
  const position = Math.min(1, Math.max(0, (value - min) / (max - min))) * (colors.length - 1);
  const lower = Math.floor(position);
  const upper = Math.min(colors.length - 1, lower + 1);
  const t = position - lower;
  const [r1, g1, b1] = hexToRgb(colors[lower]);
  const [r2, g2, b2] = hexToRgb(colors[upper]);
  const mix = (a: number, b: number) => Math.round(a + (b - a) * t);
  return `#${[mix(r1, r2), mix(g1, g2), mix(b1, b2)]
    .map((channel) => channel.toString(16).padStart(2, "0"))
    .join("")}`;
}

// Whole days between an observation and now, never negative.
export function ageInDays(observedAt: string, now: Date): number {
  return Math.max(0, Math.floor((now.getTime() - new Date(observedAt).getTime()) / 86_400_000));
}

// Sentinel-2 revisits every ~5 days; older than two missed passes is stale.
export const STALE_AFTER_DAYS = 12;
