import { describe, expect, it } from "vitest";

import type { BookingStatus } from "@/modules/bookings";

import { RECENT_JOB_LIMIT, summarizeFleetJobs, type FleetJob } from "./fleet-jobs";

let next = 0;
function job(
  status: BookingStatus,
  preferredDate: string,
  acres: Partial<FleetJob> = {}
): FleetJob {
  next += 1;
  return {
    bookingId: `booking-${next}`,
    status,
    preferredDate,
    slotLabel: null,
    farmerName: "Fake Farmer",
    place: "Fake Village",
    plannedAcres: 2,
    actualAcres: null,
    pilotUserId: "pilot-1",
    droneId: "drone-1",
    droneUid: "UA-DEMO-01",
    ...acres,
  };
}

describe("summarizeFleetJobs", () => {
  it("lists assigned and in-progress jobs as upcoming, soonest first", () => {
    const summary = summarizeFleetJobs([
      job("assigned", "2026-12-10"),
      job("in_progress", "2026-12-05"),
      job("completed", "2026-12-01", { actualAcres: 2 }),
    ]);
    expect(summary.upcoming.map((item) => item.preferredDate)).toEqual([
      "2026-12-05",
      "2026-12-10",
    ]);
  });

  it("lists completed and verified jobs as recent, newest first, capped", () => {
    const done = Array.from({ length: RECENT_JOB_LIMIT + 2 }, (_, index) =>
      job(index % 2 ? "verified" : "completed", `2026-11-${String(index + 1).padStart(2, "0")}`, {
        actualAcres: 1,
      })
    );
    const summary = summarizeFleetJobs(done);
    expect(summary.recent).toHaveLength(RECENT_JOB_LIMIT);
    expect(summary.recent[0].preferredDate).toBe(`2026-11-${RECENT_JOB_LIMIT + 2}`);
    expect(summary.completedCount).toBe(RECENT_JOB_LIMIT + 2);
  });

  it("counts actual acres of finished jobs, planned acres when none were recorded", () => {
    const summary = summarizeFleetJobs([
      job("completed", "2026-11-01", { plannedAcres: 3, actualAcres: 2.5 }),
      job("verified", "2026-11-02", { plannedAcres: 1.25, actualAcres: null }),
      job("assigned", "2026-12-01", { plannedAcres: 10 }),
    ]);
    expect(summary.acresSprayed).toBe(3.75);
  });

  it("leaves out confirmed, cancelled and rejected bookings", () => {
    const summary = summarizeFleetJobs([
      job("confirmed", "2026-12-01"),
      job("cancelled", "2026-12-02"),
      job("rejected", "2026-12-03"),
    ]);
    expect(summary).toEqual({ upcoming: [], recent: [], completedCount: 0, acresSprayed: 0 });
  });
});
