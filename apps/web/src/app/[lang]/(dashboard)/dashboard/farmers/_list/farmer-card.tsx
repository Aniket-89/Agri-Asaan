import Link from "next/link";
import { Suspense } from "react";
import { CalendarBlankIcon, PhoneIcon, PlantIcon } from "@phosphor-icons/react/dist/ssr";

import { StillFields } from "@/components/maps/still-fields";
import { Badge } from "@/components/ui";
import { format, withLocale, type Dictionary, type Locale } from "@/lib/i18n";
import { isLateBooking, type OpenBooking } from "@/modules/bookings";
import {
  BookingStatusBadge,
  Fact,
  formatAcres,
  formatBookingDate,
} from "@/modules/bookings/components/booking-ui";
import type { FarmerListItem } from "@/modules/farmers";
import type { FieldItem } from "@/modules/fields";
import { GLASS } from "@/modules/crop-monitoring/components/glass";
import { SkyNow } from "@/modules/weather/components/sky-now";

// One farmer on the list: their fields from above, what they grow, and the
// booking that comes next. The whole card opens the farmer.
export function FarmerCard({
  farmer,
  fields,
  booking,
  today,
  locale,
  t,
}: {
  farmer: FarmerListItem;
  fields: FieldItem[];
  // Their earliest open booking.
  booking: OpenBooking | undefined;
  today: string;
  locale: Locale;
  t: Dictionary;
}) {
  const f = t.farmers;
  const acres = fields.reduce((sum, field) => sum + field.areaAcres, 0);
  const crops = [...new Set(fields.map((field) => field.cropName).filter(Boolean))];
  const place =
    farmer.villageName ??
    [farmer.locality, farmer.tehsilName, farmer.districtName].filter(Boolean).join(", ");

  return (
    <article className="relative flex h-full gap-3.5 rounded-card bg-surface p-3 shadow-raised transition hover:bg-olive-50">
      <div className="relative size-24 shrink-0 overflow-hidden rounded-[14px] bg-sand-soft sm:h-auto sm:min-h-32 sm:w-32">
        {fields.length > 0 ? (
          <StillFields
            fields={fields}
            label={format(t.maps.farmerFields, { name: farmer.fullName })}
          />
        ) : null}
        {fields.length > 0 ? (
          // The sky over their first field now.
          <span className="absolute top-1.5 left-1.5">
            <Suspense fallback={null}>
              <SkyNow
                latitude={fields[0].latitude}
                longitude={fields[0].longitude}
                className={`${GLASS} text-white`}
                t={t.weather.sky}
              />
            </Suspense>
          </span>
        ) : (
          <PlantIcon
            className="absolute top-1/2 left-1/2 size-7 -translate-1/2 text-ink-faint"
            aria-hidden
          />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2 py-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-base leading-snug font-semibold text-ink">
              {/* Covers the card; the phone button sits above it. */}
              <Link
                href={withLocale(locale, `/dashboard/farmers/${farmer.id}`)}
                className="after:absolute after:inset-0 after:rounded-card"
              >
                {farmer.fullName}
              </Link>
            </h2>
            <p className="text-[13px] text-ink-muted">{place}</p>
          </div>
          <a
            href={`tel:+91${farmer.phone}`}
            aria-label={format(t.bookings.plan.call, { name: farmer.fullName })}
            title={farmer.phone}
            className="relative z-10 flex size-11 shrink-0 items-center justify-center rounded-full bg-sand-soft text-sand-ink transition hover:bg-sand lg:size-9"
          >
            <PhoneIcon className="size-[18px]" aria-hidden />
          </a>
        </div>
        {farmer.isActive && farmer.villageName ? null : (
          <div className="flex flex-wrap gap-2">
            {farmer.isActive ? null : <Badge tone="neutral">{f.inactive}</Badge>}
            {farmer.villageName ? null : (
              <Badge tone="ember">{farmer.hasRegion ? f.notPlaced : f.outsideArea}</Badge>
            )}
          </div>
        )}
        <Fact icon={<PlantIcon className="size-4" />}>
          {fields.length === 0
            ? t.fields.none
            : [
                fields.length === 1 ? f.oneField : format(f.fieldCount, { count: fields.length }),
                formatAcres(acres, locale, t.bookings),
                ...crops,
              ].join(", ")}
        </Fact>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2">
          {booking ? (
            <>
              <span
                className={`flex items-center gap-2 text-[13px] font-medium tabular-nums ${
                  isLateBooking(booking, today) ? "text-ember-ink" : "text-ink"
                }`}
              >
                <CalendarBlankIcon className="size-4 text-ink-faint" aria-hidden />
                {formatBookingDate(booking.preferredDate, locale)}
              </span>
              <BookingStatusBadge status={booking.status} t={t.bookings} />
            </>
          ) : (
            <span className="text-[13px] text-ink-muted">{f.noOpenBooking}</span>
          )}
        </div>
      </div>
    </article>
  );
}
