// Minutes since midnight for an "HH:MM" time.
export function minutesOf(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

// The stretch of the day the slot bar shows: whole hours, an hour either side
// of the slots, and never less than 06:00 to 18:00.
export function dayWindow(slots: { startTime: string; endTime: string }[]): {
  start: number;
  end: number;
} {
  const starts = slots.map((slot) => minutesOf(slot.startTime));
  const ends = slots.map((slot) => minutesOf(slot.endTime));
  const start = Math.max(0, Math.floor(Math.min(6 * 60, ...starts) / 60) * 60 - 60);
  const end = Math.min(24 * 60, Math.ceil(Math.max(18 * 60, ...ends) / 60) * 60 + 60);
  return { start, end };
}
