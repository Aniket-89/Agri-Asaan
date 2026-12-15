import { describe, expect, it } from "vitest";

import { dayWindow, minutesOf } from "./slot.rules";

describe("minutesOf", () => {
  it("counts minutes since midnight", () => {
    expect(minutesOf("00:00")).toBe(0);
    expect(minutesOf("09:30")).toBe(570);
    expect(minutesOf("18:30")).toBe(1110);
  });
});

describe("dayWindow", () => {
  it("shows 05:00 to 20:00 when the slots sit inside the working day", () => {
    expect(
      dayWindow([
        { startTime: "06:00", endTime: "09:00" },
        { startTime: "16:00", endTime: "18:30" },
      ])
    ).toEqual({ start: 5 * 60, end: 20 * 60 });
  });

  it("widens to whole hours around an early or late slot", () => {
    expect(dayWindow([{ startTime: "04:30", endTime: "21:15" }])).toEqual({
      start: 3 * 60,
      end: 23 * 60,
    });
  });

  it("stays within the day", () => {
    expect(dayWindow([{ startTime: "00:15", endTime: "23:50" }])).toEqual({
      start: 0,
      end: 24 * 60,
    });
  });

  it("falls back to the working day with no slots", () => {
    expect(dayWindow([])).toEqual({ start: 5 * 60, end: 19 * 60 });
  });
});
