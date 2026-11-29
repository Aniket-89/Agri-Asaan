// Satellite imagery for the maps: Esri World Imagery (ADR 0027).
//
// With an ArcGIS Location Platform key, tiles come from the keyed basemap
// service, which Esri licenses for commercial use. The key is a public,
// referrer-restricted browser key, not a secret. Without a key, local
// development uses Esri's public tile address so the map works out of the
// box; production without a key offers the street map only.

export type Basemap = "satellite" | "streets";

const KEYED_TILES =
  "https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
const PUBLIC_TILES =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";

// Esri's attribution requirements: "Powered by Esri" and the data sources.
export const SATELLITE_ATTRIBUTION =
  "Powered by Esri | Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community";

// Rural India is reliably covered to zoom 18; deeper zooms stretch these
// tiles instead of showing Esri's "no imagery" placeholder.
export const SATELLITE_MAX_ZOOM = 18;

export function satelliteTileUrl(
  apiKey: string | undefined,
  isDevelopment: boolean
): string | null {
  const key = apiKey?.trim();
  if (key) {
    return `${KEYED_TILES}?token=${encodeURIComponent(key)}`;
  }
  return isDevelopment ? PUBLIC_TILES : null;
}

export const SATELLITE_TILE_URL = satelliteTileUrl(
  process.env.NEXT_PUBLIC_ARCGIS_API_KEY,
  process.env.NODE_ENV === "development"
);
