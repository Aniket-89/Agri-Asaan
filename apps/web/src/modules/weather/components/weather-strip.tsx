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

// The current weather as one compact strip laid over the field map
// (ADR 0031): temperature, wind, cloud and rain chance. Icons only on
// phones, with word labels from small tablets up; screen readers always get
// the labels. Phones leave out cloud and the wind's direction, which do not
// fit in Hindi. The full forecast stays in the weather card below.
export function WeatherStrip({
  forecast,
  locale,
  t,
}: {
  forecast: Forecast | null;
  locale: Locale;
  t: Texts;
}) {
  if (!forecast) {
    return null;
  }
  const whole = new Intl.NumberFormat(locale === "hi" ? "hi-IN" : "en-IN", {
    maximumFractionDigits: 0,
  });
  const show = (value: number | null, text: string) =>
    value === null ? "–" : format(text, { value: whole.format(value) });
  const { now } = forecast;
  const wind = (
    <>
      {show(now.windKmh, t.kmh)}
      {now.windKmh === null || now.windDirection === null ? null : (
        <span className="max-sm:hidden"> {t.compass[compassPoint(now.windDirection)]}</span>
      )}
    </>
  );

  return (
    <dl
      aria-label={`${t.heading}: ${t.now}`}
      className="flex items-center gap-2.5 rounded-control bg-surface/95 px-3 py-2 text-[13px] text-ink shadow-float backdrop-blur"
    >
      <Item
        icon={<ThermometerIcon />}
        label={t.now}
        value={show(now.temperatureC, t.temperature)}
      />
      <Item icon={<WindIcon />} label={t.wind} value={wind} />
      <Item
        icon={<CloudIcon />}
        label={t.cloud}
        value={show(now.cloudPct, t.pct)}
        className="max-sm:hidden"
      />
      <Item icon={<CloudRainIcon />} label={t.rainChance} value={show(now.rainChancePct, t.pct)} />
    </dl>
  );
}

function Item({
  icon,
  label,
  value,
  className = "",
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex items-center gap-1 whitespace-nowrap not-first:border-l not-first:border-sage not-first:pl-2.5 ${className}`}
    >
      <dt className="flex items-center gap-1 text-ink-muted">
        <span aria-hidden className="size-4 [&>svg]:size-4">
          {icon}
        </span>
        <span className="sr-only sm:not-sr-only">{label}</span>
      </dt>
      <dd className="font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
