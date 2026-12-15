import { z } from "zod";

// Open-Meteo forecast (ADR 0030): the response schema and pure summaries.
// No fetching here, so everything is testable without the network.

// Weather is fetched for the field's pin rounded to 0.1° (about 10 km), so
// the exact farm location never leaves the app; forecast models are coarser
// than that anyway, and nearby fields share one cached forecast.
export function roundCoordinate(value: number): number {
  return Math.round(value * 10) / 10;
}

export const HOURLY_VARS = [
  "wind_speed_10m",
  "wind_gusts_10m",
  "wind_direction_10m",
  "cloud_cover",
  "precipitation_probability",
  "precipitation",
] as const;
export const CURRENT_VARS = [
  "temperature_2m",
  "wind_speed_10m",
  "wind_gusts_10m",
  "wind_direction_10m",
  "cloud_cover",
  "precipitation",
  "weather_code",
  "is_day",
] as const;
export const DAILY_VARS = [
  "wind_speed_10m_max",
  "wind_gusts_10m_max",
  "cloud_cover_mean",
  "precipitation_probability_max",
  "precipitation_sum",
  "temperature_2m_max",
  "temperature_2m_min",
] as const;

const value = z.number().finite().nullable();
const series = z.array(value);

export const forecastResponseSchema = z.object({
  current: z.object({
    time: z.string(),
    temperature_2m: value,
    wind_speed_10m: value,
    wind_gusts_10m: value,
    wind_direction_10m: value,
    cloud_cover: value,
    precipitation: value,
    // WMO weather code, and 1 by day or 0 by night.
    weather_code: value.optional(),
    is_day: value.optional(),
  }),
  hourly: z.object({
    time: z.array(z.string()),
    wind_speed_10m: series,
    wind_gusts_10m: series,
    wind_direction_10m: series,
    cloud_cover: series,
    precipitation_probability: series,
    precipitation: series,
  }),
  daily: z.object({
    time: z.array(z.string()),
    wind_speed_10m_max: series,
    wind_gusts_10m_max: series,
    cloud_cover_mean: series,
    precipitation_probability_max: series,
    precipitation_sum: series,
    temperature_2m_max: series,
    temperature_2m_min: series,
  }),
});
export type ForecastResponse = z.infer<typeof forecastResponseSchema>;

// Times are local to India ("2026-12-02T14:00"), as Open-Meteo returns them
// with timezone=Asia/Kolkata.
export type WeatherHour = {
  time: string;
  windKmh: number | null;
  gustKmh: number | null;
  windDirection: number | null;
  cloudPct: number | null;
  rainChancePct: number | null;
  rainMm: number | null;
};

export type WeatherDay = {
  date: string;
  windMaxKmh: number | null;
  gustMaxKmh: number | null;
  cloudMeanPct: number | null;
  rainChanceMaxPct: number | null;
  rainMm: number | null;
  tempMaxC: number | null;
  tempMinC: number | null;
};

// A plain statement of a forecast number worth noticing. It says what is
// forecast, never whether to spray.
export type WeatherNote =
  | { kind: "heavyRain"; date: string; mm: number }
  | {
      kind: "strongGusts";
      date: string;
      kmh: number;
    };

// The sky right now, as one icon on a field card.
export type Sky = "clear" | "partly" | "cloudy" | "fog" | "drizzle" | "rain" | "storm" | "snow";

export type Forecast = {
  now: WeatherHour & { temperatureC: number | null; sky: Sky | null; isDay: boolean };
  nextHours: WeatherHour[];
  days: WeatherDay[];
  notes: WeatherNote[];
};

// Thresholds for the notes: 10 mm in a day is moderate-to-heavy rain, and
// gusts of 40 km/h are strong enough to notice in the field.
export const HEAVY_RAIN_MM = 10;
export const STRONG_GUST_KMH = 40;
export const NEXT_HOURS = 12;

export function weatherNotes(days: WeatherDay[]): WeatherNote[] {
  const notes: WeatherNote[] = [];
  for (const day of days) {
    if (day.rainMm !== null && day.rainMm >= HEAVY_RAIN_MM) {
      notes.push({ kind: "heavyRain", date: day.date, mm: day.rainMm });
    }
    if (day.gustMaxKmh !== null && day.gustMaxKmh >= STRONG_GUST_KMH) {
      notes.push({ kind: "strongGusts", date: day.date, kmh: day.gustMaxKmh });
    }
  }
  return notes;
}

function hourAt(hourly: ForecastResponse["hourly"], index: number): WeatherHour {
  return {
    time: hourly.time[index],
    windKmh: hourly.wind_speed_10m[index] ?? null,
    gustKmh: hourly.wind_gusts_10m[index] ?? null,
    windDirection: hourly.wind_direction_10m[index] ?? null,
    cloudPct: hourly.cloud_cover[index] ?? null,
    rainChancePct: hourly.precipitation_probability[index] ?? null,
    rainMm: hourly.precipitation[index] ?? null,
  };
}

export function toForecast(response: ForecastResponse): Forecast {
  const { current, hourly, daily } = response;
  // The hour the current reading falls in ("2026-12-02T17:15" → "…T17:00").
  const currentHour = `${current.time.slice(0, 13)}:00`;
  const start = Math.max(
    0,
    hourly.time.findIndex((time) => time >= currentHour)
  );
  const nextHours = hourly.time
    .slice(start, start + NEXT_HOURS)
    .map((_, offset) => hourAt(hourly, start + offset));

  const days: WeatherDay[] = daily.time.map((date, index) => ({
    date,
    windMaxKmh: daily.wind_speed_10m_max[index] ?? null,
    gustMaxKmh: daily.wind_gusts_10m_max[index] ?? null,
    cloudMeanPct: daily.cloud_cover_mean[index] ?? null,
    rainChanceMaxPct: daily.precipitation_probability_max[index] ?? null,
    rainMm: daily.precipitation_sum[index] ?? null,
    tempMaxC: daily.temperature_2m_max[index] ?? null,
    tempMinC: daily.temperature_2m_min[index] ?? null,
  }));

  return {
    now: {
      time: current.time,
      temperatureC: current.temperature_2m,
      windKmh: current.wind_speed_10m,
      gustKmh: current.wind_gusts_10m,
      windDirection: current.wind_direction_10m,
      cloudPct: current.cloud_cover,
      // Not in Open-Meteo's current block: the chance for this hour.
      rainChancePct: nextHours[0]?.rainChancePct ?? null,
      rainMm: current.precipitation,
      sky: skyOf(current.weather_code ?? null, current.cloud_cover, current.precipitation),
      isDay: current.is_day !== 0,
    },
    nextHours,
    days,
    notes: weatherNotes(days),
  };
}

export const COMPASS = ["n", "ne", "e", "se", "s", "sw", "w", "nw"] as const;
export type Compass = (typeof COMPASS)[number];

// Where the wind comes from, as one of eight compass points.
export function compassPoint(degrees: number): Compass {
  const normalised = ((degrees % 360) + 360) % 360;
  return COMPASS[Math.round(normalised / 45) % 8];
}

// The sky from the WMO weather code (0 clear, 1 to 3 more cloud, 45 and 48
// fog, 51 to 57 drizzle, 61 to 67 and 80 to 82 rain, 71 to 77 and 85 to 86
// snow, 95 to 99 thunderstorm). Without a code, from cloud cover and rain.
export function skyOf(
  code: number | null,
  cloudPct: number | null,
  rainMm: number | null
): Sky | null {
  if (code !== null) {
    if (code <= 1) return "clear";
    if (code === 2) return "partly";
    if (code === 3) return "cloudy";
    if (code === 45 || code === 48) return "fog";
    if (code >= 51 && code <= 57) return "drizzle";
    if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
    if (code >= 95) return "storm";
  }
  if (rainMm !== null && rainMm > 0) return "rain";
  if (cloudPct === null) return null;
  return cloudPct < 25 ? "clear" : cloudPct < 70 ? "partly" : "cloudy";
}
