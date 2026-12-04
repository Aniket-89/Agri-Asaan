import { z } from "zod";

const accountSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  phone: z.string().min(1),
  location: z.string().min(1),
  farmIds: z.array(z.string()),
});

const farmSchema = z.object({
  id: z.string().min(1),
  ownerId: z.string().min(1),
  name: z.string().min(1),
  crop: z.string().min(1),
  areaAcres: z.number().positive(),
  location: z.string().min(1),
  reportId: z.string().optional(),
});

const findingSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  severity: z.enum(["Act now", "Keep watching", "Information only"]),
  where: z.string().min(1),
  areaAcres: z.number().nonnegative(),
  meaning: z.string().min(1),
  confirm: z.string().min(1),
  action: z.string().min(1),
  risk: z.string().min(1),
  sprayRelevant: z.boolean(),
});

const reportSchema = z.object({
  id: z.string().min(1),
  farmId: z.string().min(1),
  scanDate: z.string().min(1),
  scanTypes: z.array(z.string()),
  visualizationImage: z.string().min(1).optional(),
  visualizationWidth: z.number().int().positive().optional(),
  visualizationHeight: z.number().int().positive().optional(),
  healthScore: z.number().int().min(0).max(100),
  healthScoreLabel: z.string().min(1).default("Health score"),
  healthScoreUnit: z.string().min(1).default("/100"),
  areaEstimateOnly: z.boolean().default(false),
  healthLabel: z.string().min(1),
  headline: z.string().min(1),
  breakdown: z.array(
    z.object({
      label: z.string().min(1),
      percent: z.number().min(0).max(100),
      acres: z.number().nonnegative(),
    })
  ),
  findings: z.array(findingSchema),
  metrics: z.array(
    z.object({
      name: z.string().min(1),
      plain: z.string().min(1),
      value: z.string().min(1),
      normal: z.string().min(1),
      meaning: z.string().min(1),
    })
  ),
  stageAdvice: z.string().min(1),
  nextScanDate: z.string().min(1),
  scanDetails: z.object({
    time: z.string().min(1),
    drone: z.string().min(1),
    sensor: z.string().min(1),
    height: z.string().min(1),
    resolution: z.string().min(1),
    images: z.number().int().positive(),
    pilot: z.string().min(1),
  }),
  disclaimer: z.string().min(1),
});

const bookingStatusSchema = z.enum([
  "booked",
  "confirmed",
  "pilot_on_way",
  "in_progress",
  "processing",
  "report_ready",
  "completed",
  "cancelled",
]);

const bookingSchema = z.object({
  id: z.string().min(1),
  farmId: z.string().min(1),
  service: z.enum(["survey", "spray"]),
  status: bookingStatusSchema,
  date: z.string().min(1),
  slot: z.string().min(1),
  scanTypes: z.array(z.string()),
  purpose: z.string(),
  areaAcres: z.number().positive(),
  price: z.number().nonnegative(),
  product: z.string(),
  note: z.string(),
  pilot: z.string(),
  timeline: z.array(
    z.object({
      status: bookingStatusSchema,
      at: z.string().min(1),
    })
  ),
});

const alertSchema = z.object({
  id: z.string().min(1),
  farmId: z.string().min(1),
  title: z.string().min(1),
  body: z.string().min(1),
  action: z.enum(["report", "booking"]),
  bookingId: z.string().optional(),
  findingId: z.string().optional(),
  active: z.boolean(),
});

const notificationSchema = z.object({
  id: z.string().min(1),
  farmId: z.string().min(1),
  title: z.string().min(1),
  body: z.string().min(1),
  bookingId: z.string().optional(),
  read: z.boolean(),
  date: z.string().min(1),
});

const forecastSchema = z.object({
  day: z.string().min(1),
  condition: z.string().min(1),
  lowC: z.number(),
  highC: z.number(),
  rainChancePercent: z.number().min(0).max(100),
});

const weatherSchema = z.object({
  farmId: z.string().min(1),
  temperatureC: z.number(),
  condition: z.string().min(1),
  humidityPercent: z.number().min(0).max(100),
  windKph: z.number().nonnegative(),
  rainChancePercent: z.number().min(0).max(100),
  lowC: z.number(),
  highC: z.number(),
  spraySuitable: z.boolean(),
  suitabilityReason: z.string().min(1),
  forecast: z.array(forecastSchema),
});

export const demoSeedSchema = z.object({
  accounts: z.array(accountSchema),
  farms: z.array(farmSchema),
  reports: z.array(reportSchema),
  bookings: z.array(bookingSchema),
  alerts: z.array(alertSchema),
  notifications: z.array(notificationSchema),
  weather: z.array(weatherSchema),
});

export const demoStateSchema = demoSeedSchema.extend({
  currentAccountId: z.string().nullable(),
  checkedFindingIds: z.array(z.string()),
});

export type DemoSeed = z.infer<typeof demoSeedSchema>;
export type DemoState = z.infer<typeof demoStateSchema>;
export type DemoAccount = DemoState["accounts"][number];
export type DemoFarm = DemoState["farms"][number];
export type DemoReport = DemoState["reports"][number];
export type DemoBooking = DemoState["bookings"][number];
export type BookingStatus = z.infer<typeof bookingStatusSchema>;
export type Finding = DemoReport["findings"][number];

export function parseDemoSeed(markdown: string): DemoSeed {
  const jsonBlock = markdown.match(/```json\s*([\s\S]*?)```/i)?.[1];
  if (!jsonBlock) {
    throw new Error("Farm information is unavailable.");
  }

  let value: unknown;
  try {
    value = JSON.parse(jsonBlock);
  } catch (error) {
    throw new Error("Farm information could not be read.", {
      cause: error,
    });
  }

  const result = demoSeedSchema.safeParse(value);
  if (!result.success) {
    throw new Error(`Farm information is invalid: ${result.error.message}`);
  }

  validateSeedRelationships(result.data);
  return result.data;
}

export function createInitialDemoState(seed: DemoSeed): DemoState {
  return demoStateSchema.parse({
    ...seed,
    currentAccountId: null,
    checkedFindingIds: [],
  });
}

function validateSeedRelationships(seed: DemoSeed): void {
  const farmIds = new Set(seed.farms.map((farm) => farm.id));
  const reportIds = new Set(seed.reports.map((report) => report.id));
  const findingIds = new Set(
    seed.reports.flatMap((report) => report.findings.map((item) => item.id))
  );
  const bookingIds = new Set(seed.bookings.map((booking) => booking.id));

  for (const account of seed.accounts) {
    if (account.farmIds.some((farmId) => !farmIds.has(farmId))) {
      throw new Error(`Account "${account.id}" references an unknown farm.`);
    }
  }

  for (const farm of seed.farms) {
    const owner = seed.accounts.find((account) => account.id === farm.ownerId);
    if (!owner) {
      throw new Error(`Farm "${farm.id}" references an unknown account.`);
    }
    if (!owner.farmIds.includes(farm.id)) {
      throw new Error(`Account "${owner.id}" does not list its farm "${farm.id}".`);
    }
    if (farm.reportId && !reportIds.has(farm.reportId)) {
      throw new Error(`Farm "${farm.id}" references an unknown report.`);
    }
  }

  for (const report of seed.reports) {
    if (!farmIds.has(report.farmId)) {
      throw new Error(`Report "${report.id}" references an unknown farm.`);
    }
    const totalPercent = report.breakdown.reduce((total, item) => total + item.percent, 0);
    if (totalPercent !== 100) {
      throw new Error(`Report "${report.id}" health percentages must total 100.`);
    }
    const farm = seed.farms.find((item) => item.id === report.farmId);
    const totalAcres = report.breakdown.reduce((total, item) => total + item.acres, 0);
    if (farm && Math.abs(totalAcres - farm.areaAcres) > 0.01) {
      throw new Error(`Report "${report.id}" health acres must total the farm area.`);
    }
  }

  for (const booking of seed.bookings) {
    if (!farmIds.has(booking.farmId)) {
      throw new Error(`Booking "${booking.id}" references an unknown farm.`);
    }
  }

  for (const alert of seed.alerts) {
    if (
      !farmIds.has(alert.farmId) ||
      (alert.bookingId && !bookingIds.has(alert.bookingId)) ||
      (alert.findingId && !findingIds.has(alert.findingId))
    ) {
      throw new Error(`Alert "${alert.id}" references unavailable information.`);
    }
  }

  for (const notification of seed.notifications) {
    if (
      !farmIds.has(notification.farmId) ||
      (notification.bookingId && !bookingIds.has(notification.bookingId))
    ) {
      throw new Error(`Notification "${notification.id}" references unavailable information.`);
    }
  }

  if (seed.weather.some((item) => !farmIds.has(item.farmId))) {
    throw new Error("Weather information references an unknown farm.");
  }
}
