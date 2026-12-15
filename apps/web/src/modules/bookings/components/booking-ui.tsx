import Link from "next/link";
import {
  CaretRightIcon,
  CheckCircleIcon,
  CheckIcon,
  ClockIcon,
  DroneIcon,
  FlagCheckeredIcon,
  HourglassIcon,
  PlantIcon,
  PlayIcon,
  ProhibitIcon,
  SealCheckIcon,
  XCircleIcon,
} from "@phosphor-icons/react/dist/ssr";
import type { ReactNode } from "react";

import { Badge, Button, controlClass, Field, type BadgeTone } from "@/components/ui";
import { format, withLocale, type Dictionary, type Locale } from "@/lib/i18n";
import { bookingDateWindow, isLateBooking, type BookingStatus } from "../booking.rules";
import type { BookingListItem, SlotOption } from "../booking.service";

type FormAction = (formData: FormData) => Promise<void>;

const STATUS_LOOK: Record<BookingStatus, { tone: BadgeTone; Icon: typeof HourglassIcon }> = {
  requested: { tone: "sun", Icon: HourglassIcon },
  confirmed: { tone: "sky", Icon: CheckCircleIcon },
  rejected: { tone: "clay", Icon: XCircleIcon },
  cancelled: { tone: "neutral", Icon: ProhibitIcon },
  assigned: { tone: "sky", Icon: DroneIcon },
  in_progress: { tone: "leaf", Icon: PlayIcon },
  completed: { tone: "leaf", Icon: FlagCheckeredIcon },
  verified: { tone: "brand", Icon: SealCheckIcon },
};

export function BookingStatusBadge({
  status,
  t,
}: {
  status: BookingStatus;
  t: Dictionary["bookings"];
}) {
  const { tone, Icon } = STATUS_LOOK[status];
  return (
    <Badge tone={tone} icon={<Icon weight="fill" className="size-4" aria-hidden />}>
      {t.statuses[status]}
    </Badge>
  );
}

// The happy path of a booking, in order. Rejected and cancelled bookings
// leave it, so they show only their badge.
const JOURNEY: readonly BookingStatus[] = [
  "requested",
  "confirmed",
  "assigned",
  "in_progress",
  "completed",
  "verified",
];

// The booking's steps as a timeline (ADR 0031): done steps ticked, the
// current one in the brand colour, later ones empty. Phones show the steps
// without words (the status badge names the current one), so what to do next
// stays near the top; screen readers always get every label.
export function BookingJourney({
  status,
  t,
}: {
  status: BookingStatus;
  t: Dictionary["bookings"];
}) {
  const current = JOURNEY.indexOf(status);
  if (current < 0) {
    return null;
  }
  return (
    <ol
      aria-label={format(t.progress, {
        step: String(current + 1),
        total: String(JOURNEY.length),
        status: t.statuses[status],
      })}
      className="flex"
    >
      {JOURNEY.map((step, index) => {
        const done = index < current;
        const now = index === current;
        return (
          <li
            key={step}
            aria-current={now ? "step" : undefined}
            className={`relative flex min-w-0 flex-1 flex-col items-center gap-1.5 text-center ${
              index < JOURNEY.length - 1
                ? `after:absolute after:top-3 after:left-[calc(50%+16px)] after:h-0.5 after:w-[calc(100%-32px)] ${
                    done ? "after:bg-leaf-ink" : "after:bg-line"
                  }`
                : ""
            }`}
          >
            <span
              aria-hidden="true"
              className={`flex size-6 shrink-0 items-center justify-center rounded-full ${
                done
                  ? "bg-leaf-ink text-white"
                  : now
                    ? "bg-brand text-white shadow-button"
                    : "bg-field shadow-inset"
              }`}
            >
              {done ? <CheckIcon weight="bold" className="size-3.5" /> : null}
              {now ? <span className="size-2 rounded-full bg-white" /> : null}
            </span>
            <span
              className={`truncate text-xs max-sm:sr-only sm:w-full sm:px-1 ${
                now ? "font-semibold text-brand" : done ? "text-ink" : "text-ink-faint"
              }`}
            >
              {t.statuses[step]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function formatBookingDate(date: string, locale: Locale): string {
  // Dates are calendar days (no time zone); render them as such.
  return new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

// The short form for lists, e.g. "14 Dec".
export function formatBookingDay(date: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

export function formatAcres(area: number, locale: Locale, t: Dictionary["bookings"]): string {
  const number = new Intl.NumberFormat(locale === "hi" ? "hi-IN" : "en-IN", {
    maximumFractionDigits: 2,
  }).format(area);
  return format(t.totalAcres, { area: number });
}

export function formatBookingCount(count: number, t: Dictionary["bookings"]): string {
  return count === 1 ? t.plan.countOne : format(t.plan.count, { count });
}

// Mission-plan area against the booked acres, e.g. "Sprayed 4.3 acres ·
// booked 4 acres (+0.3)". The difference is omitted when they match.
export function formatSprayed(
  actual: number,
  booked: number,
  locale: Locale,
  t: Dictionary["bookings"],
  template: "sprayed" | "totalSprayed" = "sprayed"
): string {
  const difference = Math.round((actual - booked) * 100) / 100;
  const diff =
    difference === 0
      ? ""
      : ` (${new Intl.NumberFormat(locale === "hi" ? "hi-IN" : "en-IN", {
          maximumFractionDigits: 2,
          signDisplay: "always",
        }).format(difference)})`;
  return format(t[template], {
    actual: formatAcres(actual, locale, t),
    area: formatAcres(booked, locale, t),
    diff,
  });
}

// One small fact with its icon, used instead of dot-joined text.
export function Fact({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-ink-muted">
      <span className="text-ink-faint" aria-hidden="true">
        {icon}
      </span>
      {children}
    </span>
  );
}

// One farmer's bookings as rows: the day, what and how much, and its status.
export function BookingList({
  bookings,
  locale,
  t,
  flat = false,
}: {
  bookings: BookingListItem[];
  locale: Locale;
  t: Dictionary["bookings"];
  // Inside another card.
  flat?: boolean;
}) {
  const today = bookingDateWindow(new Date()).min;
  return (
    <ul
      className={`divide-y divide-line ${flat ? "" : "rounded-card bg-surface px-3 py-1.5 shadow-raised sm:px-4"}`}
    >
      {bookings.map((booking) => (
        <li key={booking.id}>
          <Link
            href={withLocale(locale, `/dashboard/bookings/${booking.id}`)}
            className="-mx-1.5 my-1 flex min-h-16 items-center gap-3 rounded-control px-1.5 py-2.5 transition hover:bg-field"
          >
            <span
              aria-hidden
              className="flex size-11 shrink-0 items-center justify-center rounded-full bg-field text-ink"
            >
              <DroneIcon className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span
                className={`block text-sm leading-snug font-semibold ${
                  isLateBooking(booking, today) ? "text-ember-ink" : "text-ink"
                }`}
              >
                {formatBookingDate(booking.preferredDate, locale)}
              </span>
              <span className="mt-0.5 block text-[13px] text-ink-muted">
                {formatAcres(booking.totalAcres, locale, t)}, {t.serviceTypes[booking.serviceType]}
              </span>
            </span>
            <BookingStatusBadge status={booking.status} t={t} />
            <CaretRightIcon className="size-4 shrink-0 text-ink-faint" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export type BookableField = {
  id: string;
  name: string;
  cropName: string;
  areaAcres: number;
  boundaryPresent?: boolean;
  alreadyBooked: boolean;
};

export function BookingForm({
  farmerId,
  fields,
  dateWindow,
  selectedDate,
  slots,
  returnTo,
  action,
  locale,
  t,
  serviceType = "spray",
}: {
  farmerId: string;
  fields: BookableField[];
  dateWindow: { min: string; max: string };
  // The date whose slots are listed; chosen with the GET form below.
  selectedDate: string;
  slots: SlotOption[];
  returnTo: "my-bookings" | "new-booking";
  action: FormAction;
  locale: Locale;
  t: Dictionary["bookings"];
  serviceType?: "spray" | "drone_scan";
}) {
  const scan = serviceType === "drone_scan";
  const bookable = fields.filter(
    (field) => !field.alreadyBooked && (!scan || field.boundaryPresent)
  );
  const openSlots = slots.filter((slot) => slot.available > 0);

  // Selectable tiles, ringed and tinted when chosen.
  const choice =
    "flex min-h-14 cursor-pointer items-center gap-3 rounded-[14px] bg-field px-4 py-3 transition hover:bg-olive-100 has-checked:bg-leaf-soft has-checked:ring-2 has-checked:ring-brand has-disabled:cursor-not-allowed has-disabled:opacity-55";
  const tick = "size-5 shrink-0 accent-[var(--brand)]";

  return (
    <section
      id={scan ? "book-drone-scan" : "book-spray"}
      className="scroll-mt-20 space-y-5 rounded-card bg-surface p-4 shadow-raised sm:p-6"
      aria-labelledby={scan ? "book-drone-scan-heading" : "book-spray-heading"}
    >
      <h2
        id={scan ? "book-drone-scan-heading" : "book-spray-heading"}
        className="text-[15px] leading-tight font-semibold text-olive-950"
      >
        {scan ? t.droneScanBookHeading : t.bookHeading}
      </h2>
      {bookable.length === 0 ? (
        <p className="rounded-control bg-field px-4 py-3 text-sm text-ink-muted">
          {scan ? t.droneScanNoBookableFields : t.noBookableFields}
        </p>
      ) : (
        <>
          {/* Step 1: pick a date. A plain GET form, so it works without JavaScript. */}
          <form
            method="get"
            action={scan ? "#book-drone-scan" : "#book-spray"}
            className="flex items-end gap-2"
          >
            {/* The new-booking page knows the farmer from its address. */}
            {returnTo === "new-booking" ? (
              <input type="hidden" name="farmer" value={farmerId} />
            ) : null}
            <Field label={t.preferredDate} className="min-w-0 flex-1">
              <input
                name="slotDate"
                type="date"
                required
                min={dateWindow.min}
                max={dateWindow.max}
                defaultValue={selectedDate}
                className={controlClass}
              />
            </Field>
            <Button variant="secondary">{t.showSlots}</Button>
          </form>

          {/* Step 2: pick fields and one of that date's slots. */}
          <form action={action} className="space-y-5">
            {/* Fresh id per rendered form: resubmitting the same form cannot create a duplicate. */}
            <input type="hidden" name="id" value={crypto.randomUUID()} />
            <input type="hidden" name="farmerId" value={farmerId} />
            <input type="hidden" name="returnTo" value={returnTo} />
            <input type="hidden" name="preferredDate" value={selectedDate} />
            <input type="hidden" name="serviceType" value={serviceType} />

            <fieldset className="grid gap-2 sm:grid-cols-2">
              <legend className="mb-2 text-sm font-semibold text-ink">
                {format(t.slotsFor, { date: formatBookingDate(selectedDate, locale) })}
              </legend>
              {slots.length === 0 ? (
                <p className="rounded-control bg-field px-4 py-3 text-sm text-ink-muted sm:col-span-2">
                  {t.noSlots}
                </p>
              ) : null}
              {slots.map((slot) => {
                const full = slot.available <= 0;
                return (
                  <label key={slot.id} className={choice}>
                    <input
                      type="radio"
                      name="slotId"
                      value={slot.id}
                      required
                      disabled={full}
                      defaultChecked={openSlots.length === 1 && !full}
                      className={tick}
                    />
                    <ClockIcon className="size-5 shrink-0 text-brand" aria-hidden />
                    <span className="flex flex-1 flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-ink">{slot.label}</span>
                      <span
                        className={`text-sm font-semibold ${full ? "text-clay" : "text-leaf-ink"}`}
                      >
                        {full ? t.slotFull : format(t.placesLeft, { count: slot.available })}
                      </span>
                    </span>
                  </label>
                );
              })}
            </fieldset>

            <fieldset className="grid gap-2 sm:grid-cols-2">
              <legend className="mb-2 text-sm font-semibold text-ink">
                {scan ? t.droneScanChooseFields : t.chooseFields}
              </legend>
              {fields.map((field) => (
                <label key={field.id} className={choice}>
                  <input
                    type="checkbox"
                    name="fieldIds"
                    value={field.id}
                    disabled={field.alreadyBooked || (scan && !field.boundaryPresent)}
                    defaultChecked={
                      bookable.length === 1 &&
                      !field.alreadyBooked &&
                      (!scan || field.boundaryPresent)
                    }
                    className={tick}
                  />
                  <PlantIcon className="size-5 shrink-0 text-brand" aria-hidden />
                  <span className="min-w-0">
                    <span className="block font-semibold text-ink">{field.name}</span>
                    <span className="block text-sm text-ink-muted">
                      {field.cropName}, {formatAcres(field.areaAcres, locale, t)}
                    </span>
                    {field.alreadyBooked ? (
                      <span className="block text-xs font-semibold text-sun-ink">
                        {t.alreadyBooked}
                      </span>
                    ) : scan && !field.boundaryPresent ? (
                      <span className="block text-xs font-semibold text-sun-ink">
                        {t.droneScanBoundaryRequired}
                      </span>
                    ) : null}
                  </span>
                </label>
              ))}
            </fieldset>

            <Field label={t.notes}>
              <textarea name="notes" maxLength={500} rows={3} className={controlClass} />
            </Field>
            <Button block disabled={openSlots.length === 0}>
              {scan ? t.droneScanSubmitBooking : t.submitBooking}
            </Button>
          </form>
        </>
      )}
    </section>
  );
}
