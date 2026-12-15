import { describe, expect, it } from "vitest";

import {
  compassPoint,
  forecastResponseSchema,
  roundCoordinate,
  skyOf,
  toForecast,
  weatherNotes,
  type WeatherDay,
} from "./forecast";

// A made-up 7-day response in Open-Meteo's shape (no real place).
function fakeResponse() {
  const hours = Array.from({ length: 7 * 24 }, (_, index) => {
    const day = String(2 + Math.floor(index / 24)).padStart(2, "0");
    const hour = String(index % 24).padStart(2, "0");
    return `2026-12-${day}T${hour}:00`;
  });
  const days = hours.filter((time) => time.endsWith("T00:00")).map((time) => time.slice(0, 10));
  return {
    latitude: 27.5,
    longitude: 77.6,
    timezone: "Asia/Kolkata",
    current: {
      time: "2026-12-02T17:15",
      interval: 900,
      temperature_2m: 19.4,
      wind_speed_10m: 8.2,
      wind_gusts_10m: 15.1,
      wind_direction_10m: 31,
      cloud_cover: 60,
      precipitation: 0,
    },
    hourly: {
      time: hours,
      wind_speed_10m: hours.map((_, index) => index % 30),
      wind_gusts_10m: hours.map((_, index) => (index % 30) + 5),
      wind_direction_10m: hours.map(() => 90),
      cloud_cover: hours.map((_, index) => index % 101),
      precipitation_probability: hours.map((_, index) => (index === 17 ? 35 : 0)),
      precipitation: hours.map(() => 0),
    },
    daily: {
      time: days,
      wind_speed_10m_max: [12, 14, 9, 22, 11, 10, 8],
      wind_gusts_10m_max: [20, 24, 18, 46, 21, 19, 17],
      cloud_cover_mean: [60, 35, 80, 90, 20, 10, null],
      precipitation_probability_max: [35, 10, 70, 90, 5, 0, 0],
      precipitation_sum: [0, 0, 4.2, 18.6, 0, 0, 0],
      temperature_2m_max: [24, 25, 22, 20, 24, 25, 26],
      temperature_2m_min: [12, 12, 13, 14, 11, 11, 12],
    },
  };
}

describe("roundCoordinate", () => {
  it("rounds to one decimal (about 10 km)", () => {
    expect(roundCoordinate(27.54321)).toBe(27.5);
    expect(roundCoordinate(77.66)).toBe(77.7);
    expect(roundCoordinate(-0.04)).toBe(-0);
  });
});

describe("compassPoint", () => {
  it.each([
    [0, "n"],
    [22, "n"],
    [23, "ne"],
    [90, "e"],
    [180, "s"],
    [225, "sw"],
    [338, "n"],
    [360, "n"],
    [-45, "nw"],
  ] as const)("%d° is %s", (degrees, point) => {
    expect(compassPoint(degrees)).toBe(point);
  });
});

describe("forecastResponseSchema", () => {
  it("accepts Open-Meteo's shape, with nulls", () => {
    expect(forecastResponseSchema.safeParse(fakeResponse()).success).toBe(true);
  });

  it("refuses a response missing the daily block", () => {
    const partial: Partial<ReturnType<typeof fakeResponse>> = fakeResponse();
    delete partial.daily;
    expect(forecastResponseSchema.safeParse(partial).success).toBe(false);
  });
});

describe("toForecast", () => {
  const forecast = toForecast(forecastResponseSchema.parse(fakeResponse()));

  it("starts the next hours at the current hour", () => {
    expect(forecast.nextHours).toHaveLength(12);
    expect(forecast.nextHours[0].time).toBe("2026-12-02T17:00");
    expect(forecast.nextHours[11].time).toBe("2026-12-03T04:00");
  });

  it("takes the rain chance now from the current hour", () => {
    expect(forecast.now.rainChancePct).toBe(35);
    expect(forecast.now.windKmh).toBe(8.2);
    expect(forecast.now.temperatureC).toBe(19.4);
  });

  it("keeps seven days, nulls included", () => {
    expect(forecast.days).toHaveLength(7);
    expect(forecast.days[3]).toMatchObject({ date: "2026-12-05", rainMm: 18.6, gustMaxKmh: 46 });
    expect(forecast.days[6].cloudMeanPct).toBeNull();
  });

  it("notes heavy rain and strong gusts", () => {
    expect(forecast.notes).toEqual([
      { kind: "heavyRain", date: "2026-12-05", mm: 18.6 },
      { kind: "strongGusts", date: "2026-12-05", kmh: 46 },
    ]);
  });
});

describe("weatherNotes", () => {
  const day = (changes: Partial<WeatherDay>): WeatherDay => ({
    date: "2026-12-02",
    windMaxKmh: 10,
    gustMaxKmh: 20,
    cloudMeanPct: 50,
    rainChanceMaxPct: 10,
    rainMm: 0,
    tempMaxC: 25,
    tempMinC: 12,
    ...changes,
  });

  it("notes from the thresholds upwards", () => {
    expect(weatherNotes([day({ rainMm: 9.9, gustMaxKmh: 39.9 })])).toEqual([]);
    expect(weatherNotes([day({ rainMm: 10, gustMaxKmh: 40 })])).toHaveLength(2);
  });

  it("ignores missing values", () => {
    expect(weatherNotes([day({ rainMm: null, gustMaxKmh: null })])).toEqual([]);
  });
});

describe("skyOf", () => {
  it("reads the weather code", () => {
    expect(skyOf(0, 90, 0)).toBe("clear");
    expect(skyOf(2, null, null)).toBe("partly");
    expect(skyOf(3, null, null)).toBe("cloudy");
    expect(skyOf(45, null, null)).toBe("fog");
    expect(skyOf(53, null, null)).toBe("drizzle");
    expect(skyOf(63, null, null)).toBe("rain");
    expect(skyOf(81, null, null)).toBe("rain");
    expect(skyOf(73, null, null)).toBe("snow");
    expect(skyOf(95, null, null)).toBe("storm");
  });

  it("falls back to rain and cloud cover without a code", () => {
    expect(skyOf(null, 10, 0.4)).toBe("rain");
    expect(skyOf(null, 10, 0)).toBe("clear");
    expect(skyOf(null, 50, null)).toBe("partly");
    expect(skyOf(null, 80, 0)).toBe("cloudy");
    expect(skyOf(null, null, null)).toBeNull();
  });
});
