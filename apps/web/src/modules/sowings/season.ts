// India's cropping seasons, worked out from the sowing date (ADR 0033):
// Kharif is sown June to October, Rabi November to March, Zaid April and
// May. Nothing is stored; the label follows the date.
export const SEASONS = ["kharif", "rabi", "zaid"] as const;
export type Season = (typeof SEASONS)[number];

export type SeasonLabel = { season: Season; years: string };

// `sownOn` is a calendar date, "YYYY-MM-DD". Rabi spans the turn of the
// year, so its years read "2025–26" whichever side of January it was sown.
export function seasonOf(sownOn: string): SeasonLabel {
  const year = Number(sownOn.slice(0, 4));
  const month = Number(sownOn.slice(5, 7));
  if (month >= 6 && month <= 10) {
    return { season: "kharif", years: String(year) };
  }
  if (month === 4 || month === 5) {
    return { season: "zaid", years: String(year) };
  }
  const start = month >= 11 ? year : year - 1;
  return { season: "rabi", years: `${start}–${String((start + 1) % 100).padStart(2, "0")}` };
}
