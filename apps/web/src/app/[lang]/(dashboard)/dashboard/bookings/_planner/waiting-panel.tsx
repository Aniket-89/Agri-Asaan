import Link from "next/link";
import { CaretRightIcon } from "@phosphor-icons/react/dist/ssr";

import { Badge, Panel, type BadgeTone } from "@/components/ui";
import { format, withLocale, type Dictionary, type Locale } from "@/lib/i18n";
import { bookingTasks, type BookingListItem, type BookingTask } from "@/modules/bookings";
import { formatAcres, formatBookingDay } from "@/modules/bookings/components/booking-ui";

const SHOWN = 6;

const TONES: Record<BookingTask, BadgeTone> = {
  review: "sun",
  assign: "sky",
  verify: "leaf",
  late: "ember",
};

// Beside the planner: what waits, whatever its day. Managers get every task; a
// mitra the requests nobody has confirmed yet.
export function WaitingPanel({
  bookings,
  canManage,
  today,
  locale,
  t,
}: {
  bookings: BookingListItem[];
  canManage: boolean;
  today: string;
  locale: Locale;
  t: Dictionary;
}) {
  const n = t.dashboard.needsYou;
  const tasks = bookingTasks(bookings, today).filter(({ task }) => canManage || task === "review");
  return (
    <Panel id="waiting" title={canManage ? n.heading : t.bookings.plan.unconfirmed}>
      {tasks.length === 0 ? (
        <p className="text-sm text-ink-muted">{n.none}</p>
      ) : (
        <ul className="-mx-2 -my-1 divide-y divide-line">
          {tasks.slice(0, SHOWN).map(({ booking, task }) => {
            const late = booking.preferredDate < today && task !== "verify";
            return (
              <li key={booking.id}>
                <Link
                  href={withLocale(locale, `/dashboard/bookings/${booking.id}`)}
                  className="my-0.5 flex items-center gap-3 rounded-control px-2 py-2.5 transition hover:bg-field"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm leading-snug font-semibold text-ink">
                      {booking.farmerName}
                    </span>
                    <span className="mt-0.5 block text-[13px] leading-snug text-ink-muted">
                      <span className={late ? "font-semibold text-ember-ink" : ""}>
                        {formatBookingDay(booking.preferredDate, locale)}
                      </span>
                      , {formatAcres(booking.totalAcres, locale, t.bookings)}
                    </span>
                  </span>
                  <Badge tone={late ? "ember" : TONES[task]}>{n.reasons[task]}</Badge>
                  <CaretRightIcon className="size-4 shrink-0 text-ink-faint" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {tasks.length > SHOWN ? (
        <p className="pt-3 text-[13px] text-ink-muted">
          {format(t.bookings.plan.more, { count: tasks.length - SHOWN })}
        </p>
      ) : null}
    </Panel>
  );
}
