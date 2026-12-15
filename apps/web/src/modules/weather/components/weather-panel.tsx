import {
  CaretDownIcon,
  CloudIcon,
  CloudRainIcon,
  CloudSunIcon,
  WarningIcon,
  WindIcon,
} from "@phosphor-icons/react/dist/ssr";
import type { ReactNode } from "react";

import { Panel } from "@/components/ui";
import { format, type Dictionary, type Locale } from "@/lib/i18n";

import { compassPoint, type Forecast, type WeatherDay, type WeatherNote } from "../forecast";

type Texts = Dictionary["weather"];

// Forecast around a field (ADR 0030): plain numbers for now, the next 12
// hours and the next 7 days, with notes on heavy rain or strong gusts. It
// gives no verdict on spraying; the farmer judges. `forecast` is null when
// Open-Meteo cannot be reached.
export function WeatherPanel({
  forecast,
  showNow,
  locale,
  t,
}: {
  forecast: Forecast | null;
  // Off when the page shows the current weather elsewhere.
  showNow: boolean;
  locale: Locale;
  t: Texts;
}) {
  const tag = locale === "hi" ? "hi-IN" : "en-IN";
  const whole = new Intl.NumberFormat(tag, { maximumFractionDigits: 0 });
  const tenth = new Intl.NumberFormat(tag, { maximumFractionDigits: 1 });
  const show = (value: number | null, text: string, numbers = whole) =>
    value === null ? "–" : format(text, { value: numbers.format(value) });
  const today = forecast?.days[0]?.date;
  const dayLabel = (date: string) =>
    date === today
      ? t.today
      : new Intl.DateTimeFormat(tag, {
          weekday: "short",
          day: "numeric",
          month: "short",
          timeZone: "UTC",
        }).format(new Date(`${date}T00:00:00Z`));
  const shortDayLabel = (date: string) =>
    date === today
      ? t.today
      : new Intl.DateTimeFormat(tag, { weekday: "short", timeZone: "UTC" }).format(
          new Date(`${date}T00:00:00Z`)
        );
  // Open-Meteo times are already local to India; format them as given.
  const hourLabel = (time: string) =>
    new Intl.DateTimeFormat(tag, { hour: "numeric", timeZone: "UTC" }).format(
      new Date(`${time}:00Z`)
    );

  const icon = <CloudSunIcon className="size-5" />;
  if (!forecast) {
    return (
      <Panel title={t.heading} icon={icon}>
        <p className="rounded-control bg-field px-3 py-2 text-sm text-ink-muted">{t.unavailable}</p>
      </Panel>
    );
  }

  const { now, nextHours, days, notes } = forecast;
  const windNow =
    now.windKmh === null
      ? "–"
      : now.windDirection === null
        ? show(now.windKmh, t.kmh)
        : format(t.windFrom, {
            value: whole.format(now.windKmh),
            direction: t.compass[compassPoint(now.windDirection)],
          });
  const todayRange = days[0];

  return (
    <Panel
      title={t.heading}
      icon={icon}
      action={
        showNow && now.temperatureC !== null ? (
          <span className="text-lg font-semibold text-brand tabular-nums">
            {format(t.temperature, { value: whole.format(now.temperatureC) })}
          </span>
        ) : null
      }
    >
      <div className="@container space-y-4">
        {showNow ? (
          <section aria-label={t.now} className="space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold text-ink">{t.now}</h3>
              {todayRange && todayRange.tempMinC !== null && todayRange.tempMaxC !== null ? (
                <p className="text-sm text-ink-muted">
                  {format(t.tempRange, {
                    min: whole.format(todayRange.tempMinC),
                    max: whole.format(todayRange.tempMaxC),
                  })}
                </p>
              ) : null}
            </div>
            <dl className="grid grid-cols-2 gap-2 @sm:grid-cols-4">
              <Stat icon={<WindIcon weight="bold" />} label={t.wind} value={windNow} />
              <Stat
                icon={<WindIcon weight="bold" />}
                label={t.gusts}
                value={show(now.gustKmh, t.kmh)}
              />
              <Stat
                icon={<CloudIcon weight="bold" />}
                label={t.cloud}
                value={show(now.cloudPct, t.pct)}
              />
              <Stat
                icon={<CloudRainIcon weight="bold" />}
                label={t.rainChance}
                value={show(now.rainChancePct, t.pct)}
              />
            </dl>
          </section>
        ) : null}

        {notes.length > 0 ? (
          <ul className="space-y-2">
            {notes.map((note) => (
              <li
                key={`${note.kind}-${note.date}`}
                className="flex items-start gap-2 rounded-control bg-sun-soft px-3 py-2 text-sm text-sun-ink"
              >
                <WarningIcon weight="fill" className="mt-0.5 size-4 shrink-0" aria-hidden />
                {noteText(note, dayLabel(note.date), whole, tenth, t)}
              </li>
            ))}
          </ul>
        ) : null}

        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 @4xl:grid-cols-2 @4xl:gap-10">
          {nextHours.length > 0 ? (
            <section className="space-y-2">
              <h3 className="text-sm font-semibold text-ink">{t.nextHours}</h3>
              {/* Scrolls sideways inside itself on small screens. */}
              <div
                className="overflow-x-auto rounded-control bg-field [scrollbar-width:thin]"
                tabIndex={0}
                role="region"
                aria-label={t.nextHours}
              >
                <table className="w-full min-w-max text-[13px] tabular-nums">
                  <thead>
                    <tr className="text-ink-muted">
                      <th
                        scope="row"
                        className="sticky left-0 bg-field px-3 py-2 text-left font-semibold"
                      >
                        <span className="sr-only">{t.nextHours}</span>
                      </th>
                      {nextHours.map((hour) => (
                        <th
                          key={hour.time}
                          scope="col"
                          className="px-1.5 py-2 text-center font-semibold whitespace-nowrap @4xl:px-0.5"
                        >
                          {hourLabel(hour.time)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="text-ink">
                    <HourRow
                      label={t.wind}
                      values={nextHours.map((hour) => hour.windKmh)}
                      numbers={whole}
                    />
                    <HourRow
                      label={t.gusts}
                      values={nextHours.map((hour) => hour.gustKmh)}
                      numbers={whole}
                    />
                    <HourRow
                      label={t.cloud}
                      values={nextHours.map((hour) => hour.cloudPct)}
                      numbers={whole}
                      suffix="%"
                    />
                    <HourRow
                      label={t.rainChance}
                      values={nextHours.map((hour) => hour.rainChancePct)}
                      numbers={whole}
                      suffix="%"
                    />
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-ink-muted">{t.hoursNote}</p>
              {days.length > 0 ? (
                <div className="hidden pt-4 @4xl:block">
                  <WindChart days={days} shortLabel={shortDayLabel} t={t} />
                </div>
              ) : null}
            </section>
          ) : null}

          {days.length > 0 ? (
            <section className="space-y-3">
              <h3 className="text-sm font-semibold text-ink">{t.week}</h3>
              <table className="w-full text-sm tabular-nums">
                <thead>
                  <tr className="text-left text-ink-muted">
                    <th scope="col" className="py-1.5 pr-2 font-semibold">
                      {t.day}
                    </th>
                    <th scope="col" className="px-2 py-1.5 font-semibold">
                      {t.windGusts}
                    </th>
                    <th scope="col" className="px-2 py-1.5 font-semibold">
                      {t.cloud}
                    </th>
                    <th scope="col" className="py-1.5 pl-2 font-semibold">
                      {t.rain}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-field text-ink">
                  {days.map((day) => (
                    <tr key={day.date}>
                      <th
                        scope="row"
                        className="py-2 pr-2 text-left font-semibold whitespace-nowrap"
                      >
                        {dayLabel(day.date)}
                      </th>
                      <td className="px-2 py-2 whitespace-nowrap">
                        {format(t.windGustsValue, {
                          wind: day.windMaxKmh === null ? "–" : whole.format(day.windMaxKmh),
                          gusts: show(day.gustMaxKmh, t.kmh),
                        })}
                      </td>
                      <td className="px-2 py-2">{show(day.cloudMeanPct, t.pct)}</td>
                      <td className="py-2 pl-2">
                        {show(day.rainChanceMaxPct, t.pct)}
                        {/* The amount only when some rain is expected. */}
                        {day.rainMm ? (
                          <span className="ml-1.5 text-xs text-ink-muted">
                            {show(day.rainMm, t.mm, tenth)}
                          </span>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {/* Repeats the table's wind column, so it is folded here; wide cards
                show it under the hours instead. */}
              <details className="group @4xl:hidden">
                <summary className="inline-flex min-h-9 cursor-pointer list-none items-center gap-1.5 text-[13px] font-semibold text-olive-700 [&::-webkit-details-marker]:hidden">
                  {t.weekMore}
                  <CaretDownIcon
                    weight="bold"
                    className="size-3.5 transition group-open:rotate-180"
                    aria-hidden
                  />
                </summary>
                <WindChart days={days} shortLabel={shortDayLabel} t={t} />
              </details>
            </section>
          ) : null}
        </div>

        <p className="text-xs text-ink-muted">{t.area}</p>
      </div>
    </Panel>
  );
}

function noteText(
  note: WeatherNote,
  day: string,
  whole: Intl.NumberFormat,
  tenth: Intl.NumberFormat,
  t: Texts
): string {
  return note.kind === "heavyRain"
    ? format(t.heavyRain, { day, mm: tenth.format(note.mm) })
    : format(t.strongGusts, { day, kmh: whole.format(note.kmh) });
}

function Stat({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-control bg-canvas/60 px-3 py-2">
      <dt className="flex items-center gap-1.5 text-xs text-ink-muted">
        <span className="size-3.5 [&>svg]:size-3.5" aria-hidden>
          {icon}
        </span>
        {label}
      </dt>
      <dd className="mt-0.5 font-semibold text-ink tabular-nums">{value}</dd>
    </div>
  );
}

function HourRow({
  label,
  values,
  numbers,
  suffix = "",
}: {
  label: string;
  values: (number | null)[];
  numbers: Intl.NumberFormat;
  suffix?: string;
}) {
  return (
    <tr>
      <th
        scope="row"
        className="sticky left-0 bg-field px-3 py-1.5 text-left font-semibold whitespace-nowrap text-ink-muted"
      >
        {label}
      </th>
      {values.map((value, index) => (
        <td key={index} className="px-1.5 py-1.5 text-center @4xl:px-0.5">
          {value === null ? "–" : `${numbers.format(value)}${suffix}`}
        </td>
      ))}
    </tr>
  );
}

// Highest wind (solid) and gusts (light) per day, as bars on one scale.
function WindChart({
  days,
  shortLabel,
  t,
}: {
  days: WeatherDay[];
  shortLabel: (date: string) => string;
  t: Texts;
}) {
  const top = Math.max(30, ...days.map((day) => day.gustMaxKmh ?? day.windMaxKmh ?? 0));
  const width = 320;
  const height = 120;
  const slot = width / days.length;
  const bar = Math.min(14, slot / 3);
  const y = (value: number) => height - (value / top) * height;

  return (
    <figure className="space-y-1.5">
      <figcaption className="text-xs font-semibold text-ink-muted">{t.windTrend}</figcaption>
      <svg
        viewBox={`0 0 ${width} ${height + 18}`}
        className="h-auto w-full max-w-[360px]"
        role="img"
        aria-label={t.windChart}
      >
        {days.map((day, index) => {
          const centre = slot * index + slot / 2;
          const wind = day.windMaxKmh ?? 0;
          const gust = day.gustMaxKmh ?? 0;
          return (
            <g key={day.date}>
              <rect
                x={centre - bar}
                y={y(gust)}
                width={bar}
                height={height - y(gust)}
                rx={3}
                className="fill-sky/35"
              />
              <rect
                x={centre}
                y={y(wind)}
                width={bar}
                height={height - y(wind)}
                rx={3}
                className="fill-sky"
              />
              <text
                x={centre}
                y={height + 14}
                textAnchor="middle"
                className="fill-ink-muted text-[10px]"
              >
                {shortLabel(day.date)}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="flex gap-4 text-xs text-ink-muted">
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-sky" aria-hidden />
          {t.wind}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-sky/35" aria-hidden />
          {t.gusts}
        </span>
      </p>
    </figure>
  );
}
