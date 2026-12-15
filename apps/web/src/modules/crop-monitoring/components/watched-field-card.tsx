import type { ReactNode } from "react";

import { Badge, type BadgeTone } from "@/components/ui";
import { format, withLocale, type Dictionary, type Locale } from "@/lib/i18n";
import type { GeoPolygon } from "@/lib/maps/geo";

import type { WatchPass } from "../crop-health.service";
import type { WatchedField, WatchReason } from "../pass-summary";
import { cellsFor, type PixelCell } from "../pixel-file";
import { formatIndex, formatPassDate } from "./crop-health-card";
import { FieldPhotoCard } from "./field-photo-card";

const TONES: Record<WatchReason, BadgeTone> = {
  dropped: "ember",
  stressed: "clay",
  watch: "sun",
};

export type WatchedFieldDetails = WatchedField<WatchPass> & {
  name: string;
  cropName: string;
  farmerName: string;
  boundary: GeoPolygon | null;
  pixels: PixelCell[] | null;
};

// A field worth a look, for staff. A prompt to look, never a diagnosis.
export function WatchedFieldCard({
  field,
  locale,
  t,
  weather,
}: {
  field: WatchedFieldDetails;
  locale: Locale;
  t: Dictionary;
  weather?: ReactNode;
}) {
  const c = t.cropHealth;
  const w = t.dashboard.cropWatch;
  return (
    <FieldPhotoCard
      href={withLocale(locale, `/dashboard/fields/${field.fieldId}`)}
      name={field.name}
      detail={[field.farmerName, field.cropName].filter(Boolean).join(", ")}
      badge={
        <Badge tone={TONES[field.reason]}>
          {field.reason === "dropped" ? w.dropped : c.status[field.reason]}
        </Badge>
      }
      note={
        field.drop
          ? format(w.down, {
              amount: formatIndex(field.drop.drop, locale),
              date: formatPassDate(field.drop.since.observedAt, locale),
            })
          : `${c.shortIndices.ndvi} ${formatIndex(field.latest.values.ndvi ?? 0, locale)}`
      }
      date={formatPassDate(field.latest.observedAt, locale)}
      boundary={field.boundary}
      cells={field.pixels ? cellsFor("ndvi", field.pixels) : null}
      label={format(c.mapLabel, { index: c.indices.ndvi, field: field.name })}
      clipId={`watch-${field.fieldId}`}
      weather={weather}
    />
  );
}
