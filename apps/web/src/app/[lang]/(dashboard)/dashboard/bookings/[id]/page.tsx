import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import {
  CalendarBlankIcon,
  CaretDownIcon,
  CheckCircleIcon,
  ClockIcon,
  DroneIcon,
  NoteIcon,
  PhoneIcon,
  PlantIcon,
  SealCheckIcon,
  UserPlusIcon,
} from "@phosphor-icons/react/dist/ssr";
import { z } from "zod";

import { FieldMap } from "@/components/maps/field-map";
import { StatusBanner } from "@/components/shared/status-banner";
import {
  Button,
  buttonClass,
  controlClass,
  Field,
  Page,
  PageHeader,
  Panel,
  PageSkeleton,
} from "@/components/ui";
import { format, withLocale, type Dictionary, type Locale } from "@/lib/i18n";
import { getDictionary } from "@/lib/i18n/dictionary";
import {
  BOOKING_ERROR_CODES,
  canUseBookingInbox,
  getAssignmentOptions,
  getBookingDetail,
  type AssignmentOption,
  type AssignmentOptions,
} from "@/modules/bookings";
import {
  BookingJourney,
  BookingStatusBadge,
  Fact,
  formatAcres,
  formatBookingDate,
  formatSprayed,
} from "@/modules/bookings/components/booking-ui";
import { getActiveMembershipContext } from "@/modules/organizations";

import { PaymentPanel } from "@/modules/payments/components/payment-panel";
import { getJobPayment } from "@/modules/payments/payment.service";

import { assignBookingAction, changeBookingStatusAction, recordPaymentAction } from "../actions";

export const instant = false;

const searchSchema = z.object({
  status: z.enum(["booked", "updated", "assigned", "paid"]).optional().catch(undefined),
  error: z.enum(BOOKING_ERROR_CODES).optional().catch(undefined),
});

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.bookings.detailTitle };
}

async function BookingDetailContent({
  params,
  searchParams,
  t,
  maps,
  payments,
  locale,
}: {
  params: PageProps<"/[lang]/dashboard/bookings/[id]">["params"];
  searchParams: PageProps<"/[lang]/dashboard/bookings/[id]">["searchParams"];
  t: Dictionary["bookings"];
  maps: Dictionary["maps"];
  payments: Dictionary["payments"];
  locale: Locale;
}) {
  await connection();
  const context = await getActiveMembershipContext();
  if (!context) {
    redirect(withLocale(locale, "/login"));
  }
  const bookingId = z.uuid().safeParse((await params).id);
  if (!bookingId.success) {
    notFound();
  }
  const [booking, search] = await Promise.all([
    getBookingDetail(context, bookingId.data, locale),
    searchParams.then((value) => searchSchema.parse(value)),
  ]);
  if (!booking) {
    notFound();
  }
  const isFinished = booking.status === "completed" || booking.status === "verified";
  const [options, payment] = await Promise.all([
    booking.canAssign ? getAssignmentOptions(context, booking.id) : null,
    isFinished ? getJobPayment(context.supabase, booking.id) : null,
  ]);
  // Region managers can record a payment; the database re-checks the region.
  const canRecordPayment =
    context.role === "organization_admin" || context.role === "regional_admin";

  const backHref = withLocale(
    locale,
    canUseBookingInbox(context.role) ? "/dashboard/bookings" : "/dashboard/my-bookings"
  );
  const timeFormat = new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });

  const mainAction = booking.actions.includes("confirm") || booking.actions.includes("verify");
  const hasSide = booking.actions.length > 0 || booking.assignment || options || payment;
  const actionsPanel =
    booking.actions.length > 0 ? (
      <Panel id="actions" title={t.actions}>
        <div className="space-y-4">
          {booking.actions.includes("confirm") ? (
            <form action={changeBookingStatusAction}>
              <input type="hidden" name="bookingId" value={booking.id} />
              <input type="hidden" name="toStatus" value="confirmed" />
              <Button block icon={<CheckCircleIcon weight="fill" className="size-5" aria-hidden />}>
                {t.confirm}
              </Button>
            </form>
          ) : null}
          {booking.actions.includes("verify") ? (
            <form action={changeBookingStatusAction}>
              <input type="hidden" name="bookingId" value={booking.id} />
              <input type="hidden" name="toStatus" value="verified" />
              <Button block icon={<SealCheckIcon weight="fill" className="size-5" aria-hidden />}>
                {t.verify}
              </Button>
            </form>
          ) : null}
          {booking.actions.some((action) => FOLDED_ACTIONS.includes(action)) ? (
            <div className="divide-y divide-line border-t border-line">
              {booking.actions.includes("send_back") ? (
                <ReasonAction
                  summary={t.sendBack}
                  bookingId={booking.id}
                  toStatus="in_progress"
                  reasonLabel={t.sendBackReason}
                  required
                />
              ) : null}
              {booking.actions.includes("reject") ? (
                <ReasonAction
                  summary={t.reject}
                  bookingId={booking.id}
                  toStatus="rejected"
                  reasonLabel={t.rejectReason}
                  required
                  danger
                />
              ) : null}
              {booking.actions.includes("cancel") ? (
                <ReasonAction
                  summary={t.cancel}
                  bookingId={booking.id}
                  toStatus="cancelled"
                  reasonLabel={t.cancelReason}
                />
              ) : null}
            </div>
          ) : null}
        </div>
      </Panel>
    ) : null;

  return (
    <>
      <PageHeader
        large
        back={{ href: backHref, label: t.backToBookings }}
        title={booking.farmer.fullName}
        description={booking.villageName}
        action={
          <div className="flex flex-wrap items-center gap-3">
            <BookingStatusBadge status={booking.status} t={t} />
            <a
              className={buttonClass({ variant: "secondary", size: "sm" })}
              href={`tel:+91${booking.farmer.phone}`}
            >
              <PhoneIcon className="size-4" aria-hidden />
              <span className="tabular-nums">{booking.farmer.phone}</span>
            </a>
          </div>
        }
      />

      {search.error ? <StatusBanner kind="error" text={t.errors[search.error]} /> : null}
      {search.status === "booked" ? <StatusBanner kind="success" text={t.booked} /> : null}
      {search.status === "updated" ? <StatusBanner kind="success" text={t.updated} /> : null}
      {search.status === "assigned" ? <StatusBanner kind="success" text={t.assigned} /> : null}
      {search.status === "paid" ? <StatusBanner kind="success" text={payments.recorded} /> : null}

      <Panel>
        <div className="space-y-5">
          <BookingJourney status={booking.status} t={t} />
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <Fact icon={<CalendarBlankIcon className="size-4" />}>
              {formatBookingDate(booking.preferredDate, locale)}
            </Fact>
            {booking.slotLabel ? (
              <Fact icon={<ClockIcon className="size-4" />}>{booking.slotLabel}</Fact>
            ) : null}
            <Fact icon={<DroneIcon className="size-4" />}>
              {t.serviceTypes[booking.serviceType]}
            </Fact>
            <Fact icon={<PlantIcon className="size-4" />}>
              {formatAcres(booking.totalAcres, locale, t)}
            </Fact>
          </div>
          {booking.notes ? (
            <p className="flex gap-2 rounded-control bg-sun-soft px-4 py-3 text-sm text-sun-ink">
              <NoteIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
              {booking.notes}
            </p>
          ) : null}
        </div>
      </Panel>

      <div
        className={`grid grid-cols-[minmax(0,1fr)] gap-5 lg:items-start ${
          hasSide ? "lg:grid-cols-[minmax(0,1fr)_360px]" : ""
        }`}
      >
        {/* What to do comes first on phones, and beside the fields on desktops. */}
        {hasSide ? (
          <div className="space-y-5 lg:col-start-2 lg:row-start-1">
            {mainAction ? actionsPanel : null}
            {booking.canAssign && options ? (
              <AssignmentSection
                bookingId={booking.id}
                assignment={booking.assignment}
                options={options}
                t={t}
              />
            ) : booking.assignment ? (
              <Panel id="assignment" title={t.assignment}>
                <p>
                  {format(t.assignedTo, {
                    pilot: booking.assignment.pilotName,
                    drone: booking.assignment.droneLabel,
                  })}
                </p>
              </Panel>
            ) : null}

            {payment ? (
              <Panel id="payment" title={payments.heading}>
                <PaymentPanel
                  payment={payment}
                  acres={booking.execution.actualTotalAcres}
                  record={
                    canRecordPayment
                      ? { action: recordPaymentAction, bookingId: booking.id, returnTo: "booking" }
                      : undefined
                  }
                  t={payments}
                  locale={locale}
                />
              </Panel>
            ) : null}

            {mainAction ? null : actionsPanel}
          </div>
        ) : null}
        <div className="space-y-5 lg:col-start-1 lg:row-start-1">
          <Panel id="lines" title={t.fields}>
            <div className="space-y-3">
              <FieldMap
                label={maps.bookingFields}
                labels={maps}
                pins={booking.lines.map((line) => ({
                  id: line.fieldId,
                  label: line.fieldName,
                  detail: `${line.cropName}, ${formatAcres(line.areaAcres, locale, t)}`,
                  latitude: line.latitude,
                  longitude: line.longitude,
                }))}
              />
              <ul className="grid gap-2 sm:grid-cols-2">
                {booking.lines.map((line) => (
                  <li key={line.fieldId} className="rounded-[14px] bg-field px-4 py-3">
                    <p className="font-semibold text-ink">{line.fieldName}</p>
                    <p className="text-sm text-ink-muted">
                      {line.cropName}, {formatAcres(line.areaAcres, locale, t)}
                    </p>
                    {line.actualAcres !== null ? (
                      <p className="mt-1 text-sm font-semibold text-leaf-ink">
                        {formatSprayed(line.actualAcres, line.areaAcres, locale, t)}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
              {booking.execution.actualTotalAcres !== null ? (
                <p className="rounded-xl bg-leaf-soft px-4 py-3 font-bold text-leaf-ink">
                  {formatSprayed(
                    booking.execution.actualTotalAcres,
                    booking.totalAcres,
                    locale,
                    t,
                    "totalSprayed"
                  )}
                </p>
              ) : null}
              {booking.execution.completionNotes ? (
                <p className="flex gap-2 rounded-xl bg-canvas px-4 py-3 text-sm">
                  <NoteIcon className="mt-0.5 size-4 shrink-0 text-ink-faint" aria-hidden />
                  <span>
                    <span className="font-semibold">{t.pilotNote}: </span>
                    {booking.execution.completionNotes}
                  </span>
                </p>
              ) : null}
            </div>
          </Panel>

          <Panel id="history" title={t.history}>
            <ol>
              {booking.history.map((entry, index) => (
                <li
                  key={entry.id}
                  className="relative flex gap-3 pb-4 not-last:after:absolute not-last:after:top-5 not-last:after:bottom-0 not-last:after:left-[5px] not-last:after:w-0.5 not-last:after:bg-line last:pb-0"
                >
                  <span
                    aria-hidden="true"
                    className={`mt-1.5 size-3 shrink-0 rounded-full ${
                      index === booking.history.length - 1 ? "bg-brand" : "bg-sage"
                    }`}
                  />
                  <span className="min-w-0">
                    <span className="block font-semibold text-ink">
                      {format(t.historyEntry, {
                        status: t.statuses[entry.toStatus],
                        actor: entry.actorName,
                      })}
                    </span>
                    <span className="block text-sm text-ink-muted">
                      {timeFormat.format(new Date(entry.createdAt))}
                    </span>
                    {entry.reason ? (
                      <span className="mt-1 block rounded-control bg-field px-3 py-2 text-sm">
                        {entry.reason}
                      </span>
                    ) : null}
                  </span>
                </li>
              ))}
            </ol>
          </Panel>
        </div>
      </div>
    </>
  );
}

// Actions that need a reason fold under one line each, so the main action
// (confirm or verify) stands out. Plain <details>: works without JavaScript.
const FOLDED_ACTIONS: readonly string[] = ["send_back", "reject", "cancel"];

function ReasonAction({
  summary,
  bookingId,
  toStatus,
  reasonLabel,
  required = false,
  danger = false,
}: {
  summary: string;
  bookingId: string;
  toStatus: "in_progress" | "rejected" | "cancelled";
  reasonLabel: string;
  required?: boolean;
  danger?: boolean;
}) {
  return (
    <details className="group">
      <summary
        className={`flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 font-semibold [&::-webkit-details-marker]:hidden ${
          danger ? "text-clay" : "text-ink"
        }`}
      >
        {summary}
        <CaretDownIcon
          className="size-5 text-ink-faint transition group-open:rotate-180"
          aria-hidden
        />
      </summary>
      <form action={changeBookingStatusAction} className="space-y-3 pb-4">
        <input type="hidden" name="bookingId" value={bookingId} />
        <input type="hidden" name="toStatus" value={toStatus} />
        <Field label={reasonLabel}>
          <input name="reason" required={required} maxLength={500} className={controlClass} />
        </Field>
        <Button variant={danger ? "danger" : "secondary"} block>
          {summary}
        </Button>
      </form>
    </details>
  );
}

function optionLabel(option: AssignmentOption, t: Dictionary["bookings"]): string {
  const extras = [
    !option.isHomeRegion && option.regionName
      ? format(t.otherRegion, { region: option.regionName })
      : null,
    option.isCurrent ? t.current : null,
  ].filter(Boolean);
  return extras.length > 0 ? `${option.label} (${extras.join(", ")})` : option.label;
}

function AssignmentSection({
  bookingId,
  assignment,
  options,
  t,
}: {
  bookingId: string;
  assignment: { pilotName: string; droneLabel: string } | null;
  options: AssignmentOptions;
  t: Dictionary["bookings"];
}) {
  const currentPilot = options.pilots.find((option) => option.isCurrent)?.id ?? "";
  const currentDrone = options.drones.find((option) => option.isCurrent)?.id ?? "";
  const canSubmit = options.pilots.length > 0 && options.drones.length > 0;

  return (
    <Panel id="assignment" title={t.assignment}>
      <p className="mb-4 text-ink-muted">
        {assignment
          ? format(t.assignedTo, { pilot: assignment.pilotName, drone: assignment.droneLabel })
          : t.notAssigned}
      </p>
      <form action={assignBookingAction} className="grid gap-4 sm:max-lg:grid-cols-2">
        <input type="hidden" name="bookingId" value={bookingId} />
        <Field label={t.pilot}>
          {options.pilots.length > 0 ? (
            <select
              name="pilotUserId"
              required
              defaultValue={currentPilot}
              className={controlClass}
            >
              <option value="" disabled>
                {t.choose}
              </option>
              {options.pilots.map((option) => (
                <option key={option.id} value={option.id}>
                  {optionLabel(option, t)}
                </option>
              ))}
            </select>
          ) : (
            <span className="block rounded-xl bg-clay-soft px-4 py-3 text-sm text-clay">
              {t.noFreePilots}
            </span>
          )}
        </Field>
        <Field label={t.drone}>
          {options.drones.length > 0 ? (
            <select name="droneId" required defaultValue={currentDrone} className={controlClass}>
              <option value="" disabled>
                {t.choose}
              </option>
              {options.drones.map((option) => (
                <option key={option.id} value={option.id}>
                  {optionLabel(option, t)}
                </option>
              ))}
            </select>
          ) : (
            <span className="block rounded-xl bg-clay-soft px-4 py-3 text-sm text-clay">
              {t.noFreeDrones}
            </span>
          )}
        </Field>
        <Button
          block
          disabled={!canSubmit}
          className="sm:max-lg:col-span-2"
          icon={<UserPlusIcon weight="fill" className="size-5" aria-hidden />}
        >
          {assignment ? t.reassign : t.assign}
        </Button>
      </form>
    </Panel>
  );
}

export default async function BookingDetailPage({
  params,
  searchParams,
}: PageProps<"/[lang]/dashboard/bookings/[id]">) {
  const { locale, t } = await getDictionary();

  return (
    <Page width="wide">
      <Suspense fallback={<PageSkeleton />}>
        <BookingDetailContent
          params={params}
          searchParams={searchParams}
          t={t.bookings}
          maps={t.maps}
          payments={t.payments}
          locale={locale}
        />
      </Suspense>
    </Page>
  );
}
