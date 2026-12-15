import Link from "next/link";
import type { ReactNode } from "react";

import { SATELLITE_TILE_URL } from "@/lib/maps/basemap";
import type { GeoPolygon } from "@/lib/maps/geo";
import { stillMap } from "@/lib/maps/still-map";

import { indexColor, type IndexKind } from "../indices";
import type { GridCell } from "../pixel-file";
import { svgPath } from "../svg-projection";
import { GLASS } from "./glass";

// The picture is drawn in these units and cropped to fill the card.
const WIDTH = 400;
const HEIGHT = 320;

// A photo of the ground centred on the field, with a reading's colours and
// its boundary drawn on it. Plain SVG: no map library, so many fit on a page.
// By default the field sits above the middle, clear of a glass panel at the
// foot of the card.
export function FieldPhoto({
  boundary,
  cells,
  label,
  clipId,
  kind = "ndvi",
  fill = 0.43,
  middle = 0.36,
  zoomOnHover = true,
}: {
  boundary: GeoPolygon;
  cells: GridCell[] | null;
  label: string;
  clipId: string;
  kind?: IndexKind;
  fill?: number;
  middle?: number;
  zoomOnHover?: boolean;
}) {
  const { tiles, project } = stillMap(boundary.coordinates[0], SATELLITE_TILE_URL, {
    width: WIDTH,
    height: HEIGHT,
    fill,
    middle,
  });
  const outline = svgPath(boundary.coordinates[0], project);
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={label}
      className={`absolute inset-0 size-full ${
        zoomOnHover
          ? "transition duration-500 group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          : ""
      }`}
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
      {/* A soft dark halo lifts the field off the photo. */}
      {[14, 9, 5].map((width) => (
        <path
          key={width}
          d={outline}
          fill="none"
          stroke="#000000"
          strokeOpacity={0.16}
          strokeWidth={width}
          strokeLinejoin="round"
        />
      ))}
      {cells ? (
        <>
          <clipPath id={clipId}>
            <path d={outline} />
          </clipPath>
          <g clipPath={`url(#${clipId})`} opacity={0.88}>
            {cells.map((cell, index) => {
              const color = cell.color ?? indexColor(kind, cell.value);
              return (
                <path
                  key={index}
                  d={svgPath(cell.ring.slice(0, -1), project)}
                  fill={color}
                  stroke={color}
                  strokeWidth={0.6}
                />
              );
            })}
          </g>
        </>
      ) : null}
      <path d={outline} fill="none" stroke="#ffffff" strokeWidth={2.5} strokeLinejoin="round" />
    </svg>
  );
}

// One field on Home: the photo fills the card, and what to know about it sits
// on dark frosted glass at the foot. The whole card opens the field.
export function FieldPhotoCard({
  href,
  name,
  detail,
  badge,
  note,
  date,
  boundary,
  cells,
  label,
  clipId,
  weather,
}: {
  href: string;
  name: string;
  detail: string;
  badge?: ReactNode;
  note?: ReactNode;
  // When the reading was taken.
  date?: string;
  boundary: GeoPolygon | null;
  cells: GridCell[] | null;
  label: string;
  // Unique per page, for the clip path.
  clipId: string;
  // The sky over the field now, at the top right.
  weather?: ReactNode;
}) {
  return (
    <article className="h-full">
      <Link
        href={href}
        className="group relative flex h-full min-h-[320px] flex-col justify-between gap-24 overflow-hidden rounded-card bg-olive-800 p-2.5 shadow-photo"
      >
        {boundary ? (
          <FieldPhoto boundary={boundary} cells={cells} label={label} clipId={clipId} />
        ) : null}
        {/* Shade at the edges: depth, and contrast for the words even where
            the browser cannot blur. */}
        <span
          aria-hidden
          className="absolute inset-0 rounded-card bg-linear-to-b from-black/30 via-black/0 via-35% to-black/45"
        />
        <span className="relative flex min-h-8 items-start justify-between gap-2">
          {date ? (
            <span
              className={`${GLASS} rounded-full px-3 py-1.5 text-xs leading-tight font-medium text-white tabular-nums`}
            >
              {date}
            </span>
          ) : (
            <span />
          )}
          {weather}
        </span>
        <span
          className={`${GLASS} relative block rounded-[16px] p-3.5 transition group-hover:bg-black/55`}
        >
          <span className="flex items-start justify-between gap-3">
            <span className="min-w-0">
              <span className="block text-[15px] leading-snug font-semibold text-white">
                {name}
              </span>
              <span className="mt-0.5 block text-[13px] leading-snug text-white/80">{detail}</span>
            </span>
            {badge ? <span className="shrink-0">{badge}</span> : null}
          </span>
          {note ? (
            <span className="mt-2 block border-t border-white/15 pt-2 text-[13px] leading-snug text-white/90 tabular-nums">
              {note}
            </span>
          ) : null}
        </span>
      </Link>
    </article>
  );
}
