import { SATELLITE_TILE_URL } from "@/lib/maps/basemap";
import type { LngLat } from "@/lib/maps/boundary";
import type { GeoPolygon } from "@/lib/maps/geo";
import { stillMap } from "@/lib/maps/still-map";

const WIDTH = 240;
const HEIGHT = 200;
// Degrees kept in view around a field known only by its pin, about 130 m.
const PIN_MARGIN = 0.0012;

// A small satellite picture of one or more fields: an outline where the
// boundary is drawn, a pin where it is not. Plain SVG, so a list can hold many.
export function StillFields({
  fields,
  label,
}: {
  fields: { id: string; latitude: number; longitude: number; boundary: GeoPolygon | null }[];
  label: string;
}) {
  const inView = fields.flatMap((field): LngLat[] =>
    field.boundary
      ? field.boundary.coordinates[0]
      : [
          [field.longitude - PIN_MARGIN, field.latitude - PIN_MARGIN],
          [field.longitude + PIN_MARGIN, field.latitude + PIN_MARGIN],
        ]
  );
  if (inView.length === 0) {
    return null;
  }
  const { tiles, project } = stillMap(inView, SATELLITE_TILE_URL, {
    width: WIDTH,
    height: HEIGHT,
    fill: 0.6,
  });
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={label}
      className="absolute inset-0 size-full"
    >
      {tiles.map((tile) => (
        // A hair larger than its slot, so no seam shows between tiles.
        <image
          key={tile.url}
          href={tile.url}
          x={tile.x}
          y={tile.y}
          width={tile.size + 0.5}
          height={tile.size + 0.5}
          preserveAspectRatio="none"
        />
      ))}
      {fields.map((field) => {
        if (field.boundary) {
          const points = field.boundary.coordinates[0].map((point) => project(point).join(","));
          return (
            <polygon
              key={field.id}
              points={points.join(" ")}
              className="fill-highlight stroke-white"
              fillOpacity={0.35}
              strokeWidth={3}
              strokeLinejoin="round"
            />
          );
        }
        const [x, y] = project([field.longitude, field.latitude]);
        return (
          <circle
            key={field.id}
            cx={x}
            cy={y}
            r={9}
            className="fill-highlight stroke-white"
            strokeWidth={4}
          />
        );
      })}
    </svg>
  );
}
