// Pure booking rules for the UI. They mirror set_booking_status and
// create_booking so screens only offer actions that will succeed; the
// database functions remain the enforcement layer.

export const BOOKING_STATUSES = [
  "requested",
  "confirmed",
  "rejected",
  "cancelled",
  "assigned",
  "in_progress",
  "completed",
  "verified",
] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];

// Statuses that keep a field "taken" for new bookings.
export const OPEN_BOOKING_STATUSES: readonly BookingStatus[] = [
  "requested",
  "confirmed",
  "assigned",
  "in_progress",
];

// Statuses of a booking that will not happen.
export const CALLED_OFF_BOOKING_STATUSES: readonly BookingStatus[] = ["rejected", "cancelled"];

// Still open although its day has passed. `today` is YYYY-MM-DD.
export function isLateBooking(
  booking: { status: BookingStatus; preferredDate: string },
  today: string
): boolean {
  return booking.preferredDate < today && OPEN_BOOKING_STATUSES.includes(booking.status);
}

// How many bookings sit in each status (Home summary tiles).
export function countByStatus(
  items: readonly { status: BookingStatus }[]
): Record<BookingStatus, number> {
  const counts = Object.fromEntries(BOOKING_STATUSES.map((status) => [status, 0])) as Record<
    BookingStatus,
    number
  >;
  for (const item of items) {
    counts[item.status] += 1;
  }
  return counts;
}

// What an admin has to do about a booking: answer a request, assign a pilot
// and drone, verify a finished job, or chase one that is past its date.
export type BookingTask = "review" | "assign" | "verify" | "late";

// `today` is the organization's local date, YYYY-MM-DD.
export function bookingTask(
  booking: { status: BookingStatus; preferredDate: string },
  today: string
): BookingTask | null {
  switch (booking.status) {
    case "requested":
      return "review";
    case "confirmed":
      return "assign";
    case "completed":
      return "verify";
    case "assigned":
    case "in_progress":
      return booking.preferredDate < today ? "late" : null;
    default:
      return null;
  }
}

// The admin's work queue: every booking with a task, soonest date first.
export function bookingTasks<T extends { status: BookingStatus; preferredDate: string }>(
  bookings: readonly T[],
  today: string
): { booking: T; task: BookingTask }[] {
  return bookings
    .flatMap((booking) => {
      const task = bookingTask(booking, today);
      return task ? [{ booking, task }] : [];
    })
    .sort((a, b) => a.booking.preferredDate.localeCompare(b.booking.preferredDate));
}

export type BookingAction = "confirm" | "reject" | "cancel" | "verify" | "send_back";

export type BookingActor = {
  // Organization admin, or regional admin assigned to the booking's region.
  isRegionManager: boolean;
  isRequester: boolean;
  // The farmer's own linked login.
  isFarmer: boolean;
};

export function availableBookingActions(
  status: BookingStatus,
  actor: BookingActor
): BookingAction[] {
  const actions: BookingAction[] = [];
  if (status === "requested" && actor.isRegionManager) {
    actions.push("confirm", "reject");
  }
  if (
    (status === "requested" && (actor.isRegionManager || actor.isRequester || actor.isFarmer)) ||
    ((status === "confirmed" || status === "assigned") && actor.isRegionManager)
  ) {
    actions.push("cancel");
  }
  if (status === "completed" && actor.isRegionManager) {
    actions.push("verify", "send_back");
  }
  return actions;
}

// Mirrors assign_booking: region managers assign confirmed bookings and can
// reassign while assigned.
export function canAssignBooking(status: BookingStatus, isRegionManager: boolean): boolean {
  return isRegionManager && (status === "confirmed" || status === "assigned");
}

export const BOOKING_WINDOW_DAYS = 60;
const BOOKING_TIME_ZONE = "Asia/Kolkata";

// Today in India and the last allowed preferred date, as YYYY-MM-DD strings
// (the same window create_booking enforces).
export function bookingDateWindow(now: Date): { min: string; max: string } {
  const min = new Intl.DateTimeFormat("en-CA", {
    timeZone: BOOKING_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const [year, month, day] = min.split("-").map(Number);
  const max = new Date(Date.UTC(year, month - 1, day + BOOKING_WINDOW_DAYS))
    .toISOString()
    .slice(0, 10);
  return { min, max };
}

// A YYYY-MM-DD date moved by whole days (calendar arithmetic in UTC, so no
// time zone or daylight-saving shift can change the day).
export function addDays(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

// Mirrors start_job: the assigned pilot starts an assigned job on its day
// (`today` is the organization's local date, YYYY-MM-DD).
export function canStartJob(status: BookingStatus, jobDate: string, today: string): boolean {
  return status === "assigned" && jobDate === today;
}

export const PILOT_JOB_TABS = ["today", "upcoming", "completed"] as const;
export type PilotJobTab = (typeof PILOT_JOB_TABS)[number];

// Splits a pilot's jobs into tabs. Today also holds every started job that
// is not finished yet (e.g. one sent back for correction), whatever its date.
// Completed (and verified) jobs are newest first; the others keep the given
// date/slot order.
export function groupPilotJobs<T extends { status: BookingStatus; date: string }>(
  jobs: readonly T[],
  today: string
): Record<PilotJobTab, T[]> {
  const groups: Record<PilotJobTab, T[]> = { today: [], upcoming: [], completed: [] };
  for (const job of jobs) {
    if (job.status === "completed" || job.status === "verified") {
      groups.completed.push(job);
    } else if (job.status === "in_progress" || job.date <= today) {
      groups.today.push(job);
    } else {
      groups.upcoming.push(job);
    }
  }
  groups.completed.sort((a, b) => b.date.localeCompare(a.date));
  return groups;
}

// Statuses of a booking that has been agreed and not called off.
export const PLANNED_BOOKING_STATUSES: readonly BookingStatus[] = [
  "confirmed",
  "assigned",
  "in_progress",
  "completed",
  "verified",
];

const isDone = (status: BookingStatus) => status === "completed" || status === "verified";

// Monday to Sunday of the week `today` falls in, as YYYY-MM-DD.
export function weekOf(today: string): string[] {
  const weekday = new Date(`${today}T00:00:00Z`).getUTCDay();
  const monday = addDays(today, -((weekday + 6) % 7));
  return Array.from({ length: 7 }, (_, index) => addDays(monday, index));
}

export type DayWork = {
  date: string;
  // Bookings for the day, and how many of them are finished.
  jobs: number;
  jobsDone: number;
  // Booked acres of the finished jobs, and of those still to do.
  acresDone: number;
  acresLeft: number;
};

// The agreed work of each day, by the date it is booked for.
export function workByDay(
  bookings: readonly { status: BookingStatus; preferredDate: string; totalAcres: number }[],
  days: readonly string[]
): DayWork[] {
  const acres = (items: readonly { totalAcres: number }[]) =>
    items.reduce((sum, item) => sum + item.totalAcres, 0);
  return days.map((date) => {
    const planned = bookings.filter(
      (booking) =>
        booking.preferredDate === date && PLANNED_BOOKING_STATUSES.includes(booking.status)
    );
    const done = planned.filter((booking) => isDone(booking.status));
    return {
      date,
      jobs: planned.length,
      jobsDone: done.length,
      acresDone: acres(done),
      acresLeft: acres(planned.filter((booking) => !isDone(booking.status))),
    };
  });
}

// The day the planner opens on when nobody chose one: the first from today to
// the end of the week with work on it, else today.
export function firstBusyDay(
  bookings: readonly { preferredDate: string }[],
  today: string
): string {
  return (
    bookings.reduce(
      (first, { preferredDate: date }) =>
        date >= today && (first === null || date < first) ? date : first,
      null as string | null
    ) ?? today
  );
}

// Bookings under a heading each, in the order the headings sort. `keyOf`
// gives the heading's key; null keys go last.
export function groupBookings<T>(
  bookings: readonly T[],
  keyOf: (booking: T) => string | null
): { key: string | null; bookings: T[] }[] {
  const groups = new Map<string | null, T[]>();
  for (const booking of bookings) {
    const key = keyOf(booking);
    groups.set(key, [...(groups.get(key) ?? []), booking]);
  }
  return [...groups]
    .map(([key, items]) => ({ key, bookings: items }))
    .sort((a, b) =>
      a.key === b.key ? 0 : a.key === null ? 1 : b.key === null ? -1 : a.key.localeCompare(b.key)
    );
}
