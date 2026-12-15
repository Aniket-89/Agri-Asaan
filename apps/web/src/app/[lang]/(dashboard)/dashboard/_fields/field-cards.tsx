import Link from "next/link";
import { Suspense } from "react";

import { format, withLocale, type Dictionary, type Locale } from "@/lib/i18n";
import { listFieldHealth, loadPixelCells } from "@/modules/crop-monitoring";
import { CropHealthCard } from "@/modules/crop-monitoring/components/crop-health-card";
import { GLASS } from "@/modules/crop-monitoring/components/glass";
import type { FieldItem } from "@/modules/fields";
import type { ActiveMembershipContext } from "@/modules/organizations";
import { SkyNow } from "@/modules/weather/components/sky-now";

// A farmer's fields as photo cards with their newest reading: on the
// farmer's Home and Fields pages, and on the farmer's page for staff. With
// crop monitoring off (ADR 0035) each is a plain card that opens the field.
export async function FieldCards({
  context,
  fields,
  cropMonitoring,
  canDraw,
  locale,
  t,
}: {
  context: ActiveMembershipContext;
  fields: FieldItem[];
  cropMonitoring: boolean;
  // Whether this person may draw a missing boundary.
  canDraw: boolean;
  locale: Locale;
  t: Dictionary;
}) {
  const area = new Intl.NumberFormat(locale === "hi" ? "hi-IN" : "en-IN", {
    maximumFractionDigits: 2,
  });
  const detail = (field: FieldItem) =>
    `${field.cropName}, ${format(t.fields.acres, { area: area.format(field.areaAcres) })}`;
  const fieldHref = (field: FieldItem) => withLocale(locale, `/dashboard/fields/${field.id}`);
  // The sky over each field now: glass over a photo, a plain chip elsewhere.
  // It streams in after the cards, so they never wait for the forecast.
  const weather = (field: FieldItem, onPhoto: boolean) => (
    <Suspense fallback={null}>
      <SkyNow
        latitude={field.latitude}
        longitude={field.longitude}
        className={onPhoto ? `${GLASS} text-white` : "bg-field text-ink"}
        t={t.weather.sky}
      />
    </Suspense>
  );
  const grid = "grid gap-4 sm:grid-cols-2 xl:grid-cols-[repeat(auto-fill,minmax(300px,1fr))]";

  if (!cropMonitoring) {
    return (
      <ul className={grid}>
        {fields.map((field) => (
          <li key={field.id}>
            <Link
              href={fieldHref(field)}
              className="flex items-start gap-3 rounded-card bg-surface p-5 shadow-raised transition hover:bg-field"
            >
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-ink">{field.name}</span>
                <span className="block text-sm text-ink-muted">{detail(field)}</span>
              </span>
              {weather(field, false)}
            </Link>
          </li>
        ))}
      </ul>
    );
  }

  const health = await listFieldHealth(
    context,
    fields.filter((field) => field.boundary).map((field) => field.id)
  );
  // Each card draws the latest clear pass's real pixels.
  const pixels = new Map(
    await Promise.all(
      [...health].map(
        async ([fieldId, entry]) =>
          [
            fieldId,
            entry.latestClear ? await loadPixelCells(context, entry.latestClear) : null,
          ] as const
      )
    )
  );
  const now = new Date();

  return (
    <ul className={grid}>
      {fields.map((field) => (
        <li key={field.id}>
          <CropHealthCard
            field={field}
            detail={detail(field)}
            health={health.get(field.id)}
            pixels={pixels.get(field.id) ?? null}
            viewHref={fieldHref(field)}
            drawHref={canDraw ? `${fieldHref(field)}/boundary` : null}
            now={now}
            locale={locale}
            t={t.cropHealth}
            weather={weather(field, Boolean(field.boundary))}
          />
        </li>
      ))}
    </ul>
  );
}
