import "server-only";

import { cacheLife } from "next/cache";
import { z } from "zod";

import {
  CURRENT_VARS,
  DAILY_VARS,
  forecastResponseSchema,
  HOURLY_VARS,
  roundCoordinate,
  toForecast,
  type Forecast,
} from "./forecast";

// Open-Meteo settings (ADR 0030). Both optional: without them the free API
// is used, which is for non-commercial use only (demo). With a key, the
// commercial API is used unless another address is given.
const configSchema = z.object({
  OPEN_METEO_API_KEY: z.string().trim().optional().or(z.literal("")),
  OPEN_METEO_BASE_URL: z.url().optional().or(z.literal("")),
});

function forecastUrl(latitude: number, longitude: number): URL {
  const config = configSchema.parse(process.env);
  const base =
    config.OPEN_METEO_BASE_URL ||
    (config.OPEN_METEO_API_KEY
      ? "https://customer-api.open-meteo.com"
      : "https://api.open-meteo.com");
  const url = new URL("/v1/forecast", base);
  url.search = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    timezone: "Asia/Kolkata",
    forecast_days: "7",
    wind_speed_unit: "kmh",
    current: CURRENT_VARS.join(","),
    hourly: HOURLY_VARS.join(","),
    daily: DAILY_VARS.join(","),
  }).toString();
  if (config.OPEN_METEO_API_KEY) {
    url.searchParams.set("apikey", config.OPEN_METEO_API_KEY);
  }
  return url;
}

// Cached per rounded location for about an hour (forecasts update hourly).
// Failures throw, so they are not cached.
async function cachedForecast(latitude: number, longitude: number): Promise<Forecast> {
  "use cache";
  cacheLife("hours");
  const response = await fetch(forecastUrl(latitude, longitude), {
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    throw new Error(`Open-Meteo responded ${response.status}`);
  }
  return toForecast(forecastResponseSchema.parse(await response.json()));
}

// The forecast around a field, or null when the service cannot be reached.
// Only the rounded location is sent, and nothing about it is logged.
export async function getFieldWeather(pin: {
  latitude: number;
  longitude: number;
}): Promise<Forecast | null> {
  try {
    return await cachedForecast(roundCoordinate(pin.latitude), roundCoordinate(pin.longitude));
  } catch (error) {
    console.error("Weather forecast unavailable:", error instanceof Error ? error.message : error);
    return null;
  }
}
