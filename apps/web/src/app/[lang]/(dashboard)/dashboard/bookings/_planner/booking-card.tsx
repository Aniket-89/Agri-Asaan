import Link from "next/link";
import { DroneIcon, NoteIcon, PhoneIcon, PlantIcon } from "@phosphor-icons/react/dist/ssr";

import { StillFields } from "@/components/maps/still-fields";
import { Badge, buttonClass } from "@/components/ui";
import { format, withLocale, type Dictionary, type Locale } from "@/lib/i18n";
import { bookingTask, type PlanBooking } from "@/modules/bookings";
import { BookingStatusBadge, Fact, formatAcres } from "@/modules/bookings/components/booking-ui";
import { formatRupees } from "@/modules/payments/components/payment-panel";

// One booking on the planner: where it is, whose, what is grown there, who
// flies it, what was asked, and the next step. The whole card opens it.
export function PlanCard({
  booking,
  canManage,
  today,
  showSlot = false,
  locale,
  t,
}: {
  booking: PlanBooking;
  canManage: boolean;
  today: string;
  // Off where the heading above already says the time.
  showSlot?: boolean;
  locale: Locale;
  t: Dictionary;
}) {
  const b = t.bookings;
  const task = canManage ? bookingTask(booking, today) : null;
  const acts = task !== null && task !== "late";

  return (
    <article className="relative flex gap-3.5 rounded-card bg-surface p-3 shadow-raised transition hover:bg-olive-50 sm:gap-5">
      <div className="relative size-24 shrink-0 overflow-hidden rounded-[14px] bg-olive-800 sm:h-auto sm:min-h-28 sm:w-44">
        <StillFields
          fields={booking.fields}
          label={format(b.plan.mapOf, { name: booking.farmerName })}
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2 py-1 sm:pr-2">
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
          <div className="min-w-0">
            <h4 className="text-base leading-snug font-semibold text-ink">
              {/* Covers the card; the phone button sits above it. */}
              <Link
                href={withLocale(locale, `/dashboard/bookings/${booking.id}`)}
                className="after:absolute after:inset-0 after:rounded-card"
              >
                {booking.farmerName}
              </Link>
            </h4>
            <p className="text-[13px] text-ink-muted">
              {[booking.villageName, showSlot ? booking.slot?.label : null]
                .filter(Boolean)
                .join(", ")}
            </p>
          </div>
          <BookingStatusBadge status={booking.status} t={b} />
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-1.5">
          <Fact icon={<PlantIcon className="size-4" />}>
            {booking.fields.map((field) => `${field.name} (${field.cropName})`).join(", ")}
          </Fact>
          <Fact icon={<DroneIcon className="size-4" />}>
            {b.serviceTypes[booking.serviceType]}, {formatAcres(booking.totalAcres, locale, b)}
          </Fact>
        </div>
        {booking.notes ? (
          <p className="flex gap-2 rounded-control bg-sun-soft px-3 py-2 text-[13px] leading-snug text-sun-ink">
            <NoteIcon className="mt-px size-4 shrink-0" aria-hidden />
            {booking.notes}
          </p>
        ) : null}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 pt-1">
          <div className="flex flex-wrap items-center gap-2 text-[13px] text-ink">
            {booking.assignment ? (
              <span className="font-medium">
                {booking.assignment.droneUid
                  ? format(b.assignedTo, {
                      pilot: booking.assignment.pilotName,
                      drone: booking.assignment.droneUid,
                    })
                  : booking.assignment.pilotName}
              </span>
            ) : booking.status === "confirmed" ? (
              <Badge tone="ember">{b.plan.needsPilot}</Badge>
            ) : null}
            {booking.payment ? (
              <Badge tone={booking.payment.paid ? "leaf" : "sun"}>
                {format(booking.payment.paid ? t.payments.paid : b.plan.due, {
                  amount: formatRupees(booking.payment.amount, locale),
                })}
              </Badge>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            {booking.phone ? (
              <a
                href={`tel:+91${booking.phone}`}
                aria-label={format(b.plan.call, { name: booking.farmerName })}
                className={`relative z-10 ${buttonClass({ variant: "secondary", size: "sm" })}`}
              >
                <PhoneIcon className="size-4" aria-hidden />
                <span className="tabular-nums max-sm:hidden">{booking.phone}</span>
              </a>
            ) : null}
            <span
              aria-hidden
              className={buttonClass({ variant: acts ? "primary" : "secondary", size: "sm" })}
            >
              {t.dashboard.needsYou.actions[task ?? "late"]}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
