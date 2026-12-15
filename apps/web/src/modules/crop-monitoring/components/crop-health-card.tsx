import type { ReactNode } from "react";
import Link from "next/link";
import { PolygonIcon } from "@phosphor-icons/react/dist/ssr";

import { Badge, buttonClass, type BadgeTone } from "@/components/ui";
import { format, type Dictionary, type Locale } from "@/lib/i18n";
import type { GeoPolygon } from "@/lib/maps/geo";

import type { FieldHealth } from "../crop-health.service";
import { ageInDays, healthStatus, type HealthStatus } from "../indices";
import { vigourDrop } from "../pass-summary";
import { cellsFor, type PixelCell } from "../pixel-file";
import { FieldPhotoCard } from "./field-photo-card";

type Labels = Dictionary["cropHealth"];

export const STATUS_TONES: Record<HealthStatus, BadgeTone> = {
  good: "leaf",
  watch: "sun",
  stressed: "clay",
};

export function formatPassDate(observedAt: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(observedAt));
}

export function formatAge(days: number, t: Labels): string {
  if (days === 0) {
    return t.ageToday;
  }
  return days === 1 ? t.ageOne : format(t.ageMany, { days: String(days) });
}

export function formatIndex(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === "hi" ? "hi-IN" : "en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

type CardField = { id: string; name: string; boundary: GeoPolygon | null };

// One field of a farmer: its crop health at a glance, or an
// invitation to draw the boundary that crop monitoring needs.
export function CropHealthCard({
  field,
  detail,
  health,
  pixels,
  viewHref,
  drawHref,
  now,
  locale,
  t,
  weather,
}: {
  field: CardField;
  // Crop and area.
  detail: string;
  health: FieldHealth | undefined;
  // Real 10 m pixels of the latest clear pass, if available.
  pixels: PixelCell[] | null;
  viewHref: string;
  // Null for people who may not draw the boundary.
  drawHref: string | null;
  now: Date;
  locale: Locale;
  t: Labels;
  // The sky over the field now, as an icon.
  weather?: ReactNode;
}) {
  if (!field.boundary) {
    return (
      <article className="flex h-full flex-col gap-3 rounded-card border-2 border-dashed border-sage bg-surface/60 p-5">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="flex size-11 shrink-0 items-center justify-center rounded-control bg-olive-100 text-olive-700 "
          >
            <PolygonIcon className="size-6" />
          </span>
          <div className="min-w-0">
            <h3 className="font-semibold text-ink">
              <Link href={viewHref} className="underline-offset-2 hover:underline">
                {field.name}
              </Link>
            </h3>
            <p className="text-sm text-ink-muted">{detail}</p>
          </div>
          {weather ? <span className="ml-auto">{weather}</span> : null}
        </div>
        {drawHref ? (
          <>
            <div className="space-y-1">
              <p className="font-semibold text-ink">{t.addBoundaryTitle}</p>
              <p className="text-sm text-ink-muted">
                {format(t.addBoundaryText, { field: field.name })}
              </p>
            </div>
            <Link
              href={drawHref}
              className={`${buttonClass({ variant: "secondary", size: "sm" })} mt-auto self-start`}
            >
              <PolygonIcon weight="bold" className="size-4" aria-hidden />
              {t.addBoundary}
            </Link>
          </>
        ) : null}
      </article>
    );
  }

  const latest = health?.latestClear ?? null;
  const ndvi = latest?.values.ndvi ?? null;
  const drop = health ? vigourDrop(health.observations) : null;

  return (
    <FieldPhotoCard
      href={viewHref}
      name={field.name}
      detail={detail}
      badge={
        ndvi !== null ? (
          <Badge tone={STATUS_TONES[healthStatus("ndvi", ndvi)]}>
            {t.status[healthStatus("ndvi", ndvi)]}
          </Badge>
        ) : undefined
      }
      note={
        drop ? (
          <span className="font-medium text-ember-soft">
            {format(t.dropAlert, {
              amount: formatIndex(drop.drop, locale),
              date: formatPassDate(drop.since.observedAt, locale),
            })}
          </span>
        ) : ndvi !== null ? (
          `${t.shortIndices.ndvi} ${formatIndex(ndvi, locale)}`
        ) : (
          t.waiting
        )
      }
      date={
        latest
          ? `${formatPassDate(latest.observedAt, locale)}, ${formatAge(ageInDays(latest.observedAt, now), t)}`
          : undefined
      }
      boundary={field.boundary}
      cells={pixels ? cellsFor("ndvi", pixels) : null}
      label={format(t.mapLabel, { index: t.indices.ndvi, field: field.name })}
      clipId={`card-${field.id}`}
      weather={weather}
    />
  );
}
