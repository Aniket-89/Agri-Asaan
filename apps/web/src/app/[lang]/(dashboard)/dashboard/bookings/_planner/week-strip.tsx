import Link from "next/link";
import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react/dist/ssr";

import { buttonClass } from "@/components/ui";
import type { Dictionary, Locale } from "@/lib/i18n";
import { bookingTask, type PlanBooking } from "@/modules/bookings";
import {
  formatAcres,
  formatBookingCount,
  formatBookingDay,
} from "@/modules/bookings/components/booking-ui";

const roundButton =
  "flex size-10 items-center justify-center rounded-full bg-field text-ink transition hover:bg-olive-100";

// The week, a button a day: how many bookings and acres it holds, and a dot
// where one of them waits for the viewer.
export function WeekStrip({
  days,
  selected,
  today,
  bookings,
  canManage,
  hrefs,
  locale,
  t,
}: {
  days: string[];
  selected: string;
  today: string;
  bookings: PlanBooking[];
  canManage: boolean;
  hrefs: { day: (date: string) => string; previous: string; next: string; today: string };
  locale: Locale;
  t: Dictionary;
}) {
  const p = t.bookings.plan;
  const weekday = (date: string, style: "short" | "long") =>
    new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", {
      weekday: style,
      timeZone: "UTC",
    }).format(new Date(`${date}T00:00:00Z`));

  return (
    <section
      aria-labelledby="week-heading"
      className="rounded-card bg-surface p-3 shadow-raised sm:p-4"
    >
      <div className="mb-3 flex items-center justify-between gap-3 px-1">
        <h2 id="week-heading" className="text-[15px] font-semibold text-olive-950 tabular-nums">
          {formatBookingDay(days[0], locale)} – {formatBookingDay(days[6], locale)}
        </h2>
        <div className="flex items-center gap-2">
          <Link
            href={hrefs.today}
            scroll={false}
            className={buttonClass({ variant: "secondary", size: "sm" })}
          >
            {t.dashboard.today}
          </Link>
          <Link
            href={hrefs.previous}
            scroll={false}
            aria-label={p.previousWeek}
            className={roundButton}
          >
            <CaretLeftIcon weight="bold" className="size-4" aria-hidden />
          </Link>
          <Link href={hrefs.next} scroll={false} aria-label={p.nextWeek} className={roundButton}>
            <CaretRightIcon weight="bold" className="size-4" aria-hidden />
          </Link>
        </div>
      </div>
      <ul className="grid grid-cols-7 gap-1 sm:gap-2">
        {days.map((date) => {
          const items = bookings.filter((booking) => booking.preferredDate === date);
          const count = formatBookingCount(items.length, t.bookings);
          const acres = formatAcres(
            items.reduce((sum, booking) => sum + booking.totalAcres, 0),
            locale,
            t.bookings
          );
          const waiting = canManage && items.some((booking) => bookingTask(booking, today));
          const active = date === selected;
          const isToday = date === today;
          return (
            <li key={date}>
              <Link
                href={hrefs.day(date)}
                scroll={false}
                aria-current={active ? "date" : undefined}
                aria-label={[
                  isToday ? t.dashboard.today : null,
                  `${weekday(date, "long")} ${formatBookingDay(date, locale)}`,
                  ...(items.length > 0 ? [count, acres] : [p.dayNone]),
                  waiting ? t.dashboard.needsYou.heading : null,
                ]
                  .filter(Boolean)
                  .join(", ")}
                className={`relative flex h-full min-h-[88px] flex-col items-center rounded-[14px] px-1 py-2.5 transition sm:min-h-[112px] sm:items-start sm:px-3.5 ${
                  active ? "bg-olive-950 text-white" : "bg-field text-ink hover:bg-olive-100"
                }`}
              >
                {waiting ? (
                  <span
                    aria-hidden
                    className="absolute top-1.5 right-1.5 size-2 rounded-full bg-ember sm:top-3 sm:right-3 sm:size-2.5"
                  />
                ) : null}
                <span className={`text-[13px] ${active ? "text-white/75" : "text-ink-muted"}`}>
                  {weekday(date, "short")}
                </span>
                <span
                  className={`text-xl leading-tight tabular-nums sm:text-[26px] ${
                    isToday && !active ? "font-bold text-brand" : ""
                  }`}
                >
                  {Number(date.slice(8))}
                </span>
                {items.length > 0 ? (
                  <>
                    <span
                      className={`mt-1 rounded-full px-2 text-xs leading-5 font-semibold tabular-nums sm:hidden ${
                        active ? "bg-highlight text-olive-950" : "bg-olive-950 text-white"
                      }`}
                    >
                      {items.length}
                    </span>
                    <span className="mt-auto hidden pt-1 text-[13px] leading-snug tabular-nums sm:block">
                      <span className="block font-semibold">{count}</span>
                      <span className={active ? "text-white/75" : "text-ink-muted"}>{acres}</span>
                    </span>
                  </>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
