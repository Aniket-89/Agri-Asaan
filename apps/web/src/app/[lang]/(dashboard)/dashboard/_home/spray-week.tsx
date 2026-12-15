import { Panel } from "@/components/ui";
import { format, type Dictionary, type Locale } from "@/lib/i18n";
import type { DayWork } from "@/modules/bookings";

// The week's booked acres, a column a day: sprayed at the foot, still to
// spray on top. Each column carries its total, and the full split as text for
// screen readers and on hover.
export function SprayWeek({
  week,
  today,
  locale,
  t,
}: {
  week: DayWork[];
  today: string;
  locale: Locale;
  t: Dictionary;
}) {
  const w = t.dashboard.week;
  const tag = locale === "hi" ? "hi-IN" : "en-IN";
  const number = (value: number) =>
    new Intl.NumberFormat(tag, { maximumFractionDigits: 1 }).format(value);
  const dayName = (date: string, weekday: "short" | "long") =>
    new Intl.DateTimeFormat(tag, { weekday, timeZone: "UTC" }).format(
      new Date(`${date}T00:00:00Z`)
    );
  const total = (day: DayWork) => day.acresDone + day.acresLeft;
  const highest = Math.max(...week.map(total));
  const sum = week.reduce((acres, day) => acres + total(day), 0);
  const done = week.reduce((acres, day) => acres + day.acresDone, 0);

  return (
    <Panel
      id="spray-week"
      title={w.heading}
      className="flex h-full flex-col"
      action={
        sum > 0 ? (
          <ul className="flex flex-wrap justify-end gap-x-4 gap-y-1 text-[13px] text-ink-muted">
            {[
              { label: w.done, dot: "bg-highlight" },
              { label: w.left, dot: "bg-olive-950" },
            ].map((item) => (
              <li key={item.label} className="flex items-center gap-1.5">
                <span aria-hidden className={`size-2.5 rounded-full ${item.dot}`} />
                {item.label}
              </li>
            ))}
          </ul>
        ) : null
      }
    >
      {sum === 0 ? (
        <p className="text-sm text-ink-muted">{w.none}</p>
      ) : (
        <>
          <p className="text-[13px] text-ink-muted">
            {format(w.total, { done: number(done), total: number(sum) })}
          </p>
          <ul className="mt-3 grid min-h-[190px] flex-1 grid-cols-7 gap-1">
            {week.map((day) => {
              const label = format(w.day, {
                day: dayName(day.date, "long"),
                done: number(day.acresDone),
                left: number(day.acresLeft),
              });
              return (
                <li key={day.date} title={label} className="flex flex-col items-center">
                  <span className="sr-only">{label}</span>
                  <span aria-hidden className="relative block w-full flex-1">
                    {total(day) > 0 ? (
                      // Its share of the height left under the number.
                      <span
                        className="absolute bottom-0 left-1/2 flex min-h-6 w-6 -translate-x-1/2 flex-col"
                        style={{ height: `calc((100% - 24px) * ${total(day) / highest})` }}
                      >
                        <span className="absolute bottom-full left-1/2 mb-1.5 -translate-x-1/2 text-[13px] leading-none font-semibold text-ink tabular-nums">
                          {number(total(day))}
                        </span>
                        <span className="flex flex-1 flex-col gap-0.5 overflow-hidden rounded-full">
                          {day.acresLeft > 0 ? (
                            <span className="bg-olive-950" style={{ flexGrow: day.acresLeft }} />
                          ) : null}
                          {day.acresDone > 0 ? (
                            <span className="bg-highlight" style={{ flexGrow: day.acresDone }} />
                          ) : null}
                        </span>
                      </span>
                    ) : (
                      <span className="absolute bottom-0 left-1/2 h-1.5 w-6 -translate-x-1/2 rounded-full bg-line" />
                    )}
                  </span>
                  <span
                    aria-hidden
                    className={`mt-2 rounded-full px-2.5 py-1 text-[12.5px] leading-tight ${
                      day.date === today
                        ? "bg-olive-950 font-semibold text-white"
                        : "text-ink-muted"
                    }`}
                  >
                    {dayName(day.date, "short")}
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Panel>
  );
}
