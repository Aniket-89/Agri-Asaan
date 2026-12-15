import {
  CloudIcon,
  CloudRainIcon,
  ThermometerIcon,
  WindIcon,
} from "@phosphor-icons/react/dist/ssr";
import type { ReactNode } from "react";

import { format, type Dictionary, type Locale } from "@/lib/i18n";

import { compassPoint, type Forecast } from "../forecast";

type Texts = Dictionary["weather"];

// The weather right now as four small cards beside the field's readings
// (ADR 0031, ADR 0040). The hours and days ahead are in the weather card.
export function WeatherTiles({
  forecast,
  locale,
  t,
  className,
}: {
  forecast: Forecast | null;
  locale: Locale;
  t: Texts;
  // The grid's shape beside its neighbour.
  className: string;
}) {
  if (!forecast) {
    return null;
  }
  const whole = new Intl.NumberFormat(locale === "hi" ? "hi-IN" : "en-IN", {
    maximumFractionDigits: 0,
  });
  const show = (value: number | null, text: string) =>
    value === null ? "–" : format(text, { value: whole.format(value) });
  const { now, days } = forecast;
  const today = days[0];
  const direction =
    now.windDirection === null ? "" : `, ${t.compass[compassPoint(now.windDirection)]}`;

  return (
    <dl
      aria-label={`${t.heading}: ${t.now}`}
      className={`grid auto-rows-fr grid-cols-2 gap-3 ${className}`}
    >
      <Tile
        icon={<ThermometerIcon />}
        label={t.now}
        value={show(now.temperatureC, t.temperature)}
        note={
          today && today.tempMinC !== null && today.tempMaxC !== null
            ? format(t.tempRange, {
                min: whole.format(today.tempMinC),
                max: whole.format(today.tempMaxC),
              })
            : null
        }
      />
      <Tile
        icon={<WindIcon />}
        label={`${t.wind}${direction}`}
        value={show(now.windKmh, t.kmh)}
        note={now.gustKmh === null ? null : `${t.gusts} ${show(now.gustKmh, t.kmh)}`}
      />
      <Tile icon={<CloudIcon />} label={t.cloud} value={show(now.cloudPct, t.pct)} />
      <Tile icon={<CloudRainIcon />} label={t.rainChance} value={show(now.rainChancePct, t.pct)} />
    </dl>
  );
}

function Tile({
  icon,
  label,
  value,
  note = null,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  note?: string | null;
}) {
  return (
    <div className="rounded-card bg-surface p-4 shadow-raised">
      <dt className="flex items-center justify-between gap-2 text-[13px] text-ink-muted">
        {label}
        <span
          aria-hidden
          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-field text-ink [&>svg]:size-4"
        >
          {icon}
        </span>
      </dt>
      <dd className="mt-2">
        <span className="block text-[22px] leading-none tracking-tight whitespace-nowrap text-ink tabular-nums">
          {value}
        </span>
        {note ? (
          <span className="mt-1.5 block text-[12px] leading-tight text-ink-muted tabular-nums">
            {note}
          </span>
        ) : null}
      </dd>
    </div>
  );
}
