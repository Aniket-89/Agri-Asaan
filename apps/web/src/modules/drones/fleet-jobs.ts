import type { BookingStatus } from "@/modules/bookings";

// A booking a pilot or drone is currently assigned to, as shown on the pilot
// and drone detail pages. Only bookings the viewer may see are listed (RLS on
// bookings and booking_assignments), so a regional admin sees jobs in their
// own regions.
export type FleetJob = {
  bookingId: string;
  status: BookingStatus;
  preferredDate: string;
  slotLabel: string | null;
  farmerName: string | null;
  place: string | null;
  plannedAcres: number;
  actualAcres: number | null;
  pilotUserId: string;
  droneId: string | null;
  droneUid: string | null;
};

export type FleetJobSummary = {
  // Assigned or in progress, soonest first.
  upcoming: FleetJob[];
  // Completed or verified, newest first, at most RECENT_JOB_LIMIT.
  recent: FleetJob[];
  completedCount: number;
  // Actual acres of completed and verified jobs (planned acres when a job
  // has no actual figure).
  acresSprayed: number;
};

export const RECENT_JOB_LIMIT = 10;

export const UPCOMING_JOB_STATUSES: readonly BookingStatus[] = ["assigned", "in_progress"];
const DONE: readonly BookingStatus[] = ["completed", "verified"];

export function summarizeFleetJobs(jobs: FleetJob[]): FleetJobSummary {
  const upcoming = jobs
    .filter((job) => UPCOMING_JOB_STATUSES.includes(job.status))
    .sort((a, b) => a.preferredDate.localeCompare(b.preferredDate));
  const done = jobs
    .filter((job) => DONE.includes(job.status))
    .sort((a, b) => b.preferredDate.localeCompare(a.preferredDate));
  const acres = done.reduce((sum, job) => sum + (job.actualAcres ?? job.plannedAcres), 0);
  return {
    upcoming,
    recent: done.slice(0, RECENT_JOB_LIMIT),
    completedCount: done.length,
    acresSprayed: Math.round(acres * 100) / 100,
  };
}
