import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { createInitialDemoState, parseDemoSeed, type DemoSeed } from "./demo-model";
import { loadDemoState, resetDemoState, saveDemoState, type DemoStorage } from "./demo-storage";

const seed: DemoSeed = {
  accounts: [
    {
      id: "farmer-1",
      name: "Ramesh Kumar",
      phone: "0000000003",
      location: "Guntur",
      farmIds: ["farm-1"],
    },
  ],
  farms: [
    {
      id: "farm-1",
      ownerId: "farmer-1",
      name: "North Plot",
      crop: "Chilli",
      areaAcres: 2,
      location: "Guntur",
      reportId: "report-1",
    },
  ],
  reports: [
    {
      id: "report-1",
      farmId: "farm-1",
      scanDate: "2026-12-01",
      scanTypes: ["Crop Health Scan"],
      healthScore: 70,
      healthScoreLabel: "Health score",
      healthScoreUnit: "/100",
      areaEstimateOnly: false,
      healthLabel: "Needs attention",
      headline: "Crop vigour is steady.",
      breakdown: [
        { label: "Healthy", percent: 70, acres: 1.4 },
        { label: "Needs a look", percent: 20, acres: 0.4 },
        { label: "Stressed", percent: 10, acres: 0.2 },
      ],
      findings: [],
      metrics: [],
      stageAdvice: "Continue monitoring crop growth.",
      nextScanDate: "2026-12-10",
      scanDetails: {
        time: "11:00 AM",
        drone: "P10 pro",
        sensor: "Multispectral camera",
        height: "40 m",
        resolution: "2 cm per pixel",
        images: 10,
        pilot: "Anil Kumar",
      },
      disclaimer: "Observation is for farm planning.",
    },
  ],
  bookings: [],
  alerts: [],
  notifications: [],
  weather: [],
};

class MemoryStorage implements DemoStorage {
  private readonly values = new Map<string, string>();

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }
}

describe("Smart Crop Doctor data model", () => {
  it("loads the checked-in Markdown seed", () => {
    const markdown = readFileSync(
      resolve(process.cwd(), "public/content/smart-crop-doctor/seed.md"),
      "utf8"
    );
    const parsed = parseDemoSeed(markdown);

    expect(parsed.accounts).toHaveLength(2);
    expect(parsed.accounts.map((account) => account.phone)).toEqual(["9876543210", "9876543211"]);
    expect(parsed.accounts[0]?.farmIds).toContain("farm-ramesh-paddy");
    expect(parsed.farms.find((farm) => farm.id === "farm-ramesh-paddy")).toMatchObject({
      ownerId: "farmer-chilli",
      crop: "Paddy",
      location: "Kallur, Khammam, Telangana",
    });
    expect(parsed.reports.map((report) => report.farmId)).toEqual(["farm-chilli", "farm-paddy"]);
    expect(parsed.reports.map((report) => report.scanDetails.drone)).toEqual([
      "P10 pro",
      "P10 pro",
    ]);
    expect(parsed.reports.map((report) => report.scanDetails.resolution)).toEqual([
      "2 cm per pixel",
      "2 cm per pixel",
    ]);
    expect(parsed.reports.map((report) => report.metrics.map((metric) => metric.name))).toEqual([
      ["NDVI", "NDRE", "GNDVI", "Canopy cover", "Plant count", "Visible colour zones"],
      ["NDVI", "NDRE", "GNDVI", "Canopy cover", "Hill count", "Visible colour zones"],
    ]);
    const chilliReport = parsed.reports.find((report) => report.id === "report-chilli");
    expect(chilliReport).toMatchObject({
      healthScore: 72,
      healthScoreLabel: "Health score",
      healthScoreUnit: "%",
      areaEstimateOnly: true,
      healthLabel: "Needs attention",
      visualizationImage: "/content/smart-crop-doctor/chilli-field-index-map.png",
      breakdown: [
        { label: "Higher relative vigour", percent: 72, acres: 1.8 },
        { label: "Intermediate relative vigour", percent: 18, acres: 0.45 },
        { label: "Lower relative vigour", percent: 10, acres: 0.25 },
      ],
      findings: [
        expect.objectContaining({
          id: "chilli-low-vigour-zone",
          title: "Lower relative vigour zone visible",
        }),
        expect.objectContaining({ id: "chilli-check-leaf-curl", areaAcres: 0 }),
        expect.objectContaining({ id: "chilli-check-pests", areaAcres: 0 }),
        expect.objectContaining({ id: "chilli-check-water-stress", areaAcres: 0 }),
        expect.objectContaining({ id: "chilli-check-plant-gaps", areaAcres: 0 }),
        expect.objectContaining({ id: "chilli-check-nutrition", areaAcres: 0 }),
      ],
    });
    const paddyReport = parsed.reports.find((report) => report.id === "report-paddy");
    expect(paddyReport).toMatchObject({
      farmId: "farm-paddy",
      healthScore: 68,
      healthScoreLabel: "Health score",
      healthScoreUnit: "%",
      areaEstimateOnly: true,
      visualizationImage: "/content/smart-crop-doctor/srinivas-paddy-field-index-map.jpg",
      visualizationWidth: 922,
      visualizationHeight: 768,
      breakdown: [
        { label: "Higher relative vigour", percent: 66, acres: 1.98 },
        { label: "Intermediate relative vigour", percent: 11, acres: 0.33 },
        { label: "Lower relative vigour", percent: 23, acres: 0.69 },
      ],
      findings: [
        expect.objectContaining({
          id: "paddy-low-vigour-zone",
          title: "Lower relative vigour colours visible",
        }),
      ],
    });
    expect(paddyReport?.metrics).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: "NDVI", value: "Not provided" }),
        expect.objectContaining({ name: "NDRE", value: "Not provided" }),
        expect.objectContaining({ name: "GNDVI", value: "Not provided" }),
        expect.objectContaining({ name: "Canopy cover", value: "Not measured" }),
        expect.objectContaining({ name: "Hill count", value: "Not measured" }),
      ])
    );
    expect(
      paddyReport?.findings.map((finding) => `${finding.title} ${finding.meaning}`).join(" ")
    ).not.toMatch(/nitrogen shortage|leaf blight|planthopper|missing hills|uneven water level/i);
    expect(
      [
        ...parsed.alerts
          .filter((alert) => alert.farmId === "farm-paddy")
          .map((alert) => `${alert.title} ${alert.body}`),
        ...parsed.notifications
          .filter((notification) => notification.farmId === "farm-paddy")
          .map((notification) => `${notification.title} ${notification.body}`),
      ].join(" ")
    ).not.toMatch(/nitrogen shortage|leaf blight|planthopper|missing hills|north-east bund/i);
    for (const report of [chilliReport, paddyReport]) {
      const image = report?.visualizationImage;
      expect(image).toBeDefined();
      if (image) {
        expect(existsSync(resolve(process.cwd(), "public", image.slice(1)))).toBe(true);
      }
    }
    expect(
      chilliReport?.findings
        .filter((finding) => finding.id !== "chilli-low-vigour-zone")
        .every(
          (finding) =>
            finding.severity !== "Act now" &&
            /not confirmed|not been confirmed|not been established/.test(
              finding.meaning.toLowerCase()
            )
        )
    ).toBe(true);
    expect(chilliReport?.metrics).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: "NDVI", value: "0.76" }),
        expect.objectContaining({ name: "NDRE", value: "0.38" }),
        expect.objectContaining({ name: "GNDVI", value: "0.65" }),
        expect.objectContaining({ name: "Canopy cover", value: "~70%" }),
        expect.objectContaining({ name: "Plant count", value: "~30,000 plants" }),
      ])
    );
    expect(parsed.alerts.filter((alert) => alert.farmId === "farm-chilli")).not.toEqual(
      expect.arrayContaining([
        expect.objectContaining({ title: expect.stringMatching(/leaf curl|wet patch/i) }),
      ])
    );
    expect(
      parsed.notifications
        .filter((notification) => notification.farmId === "farm-chilli")
        .map((notification) => `${notification.title} ${notification.body}`)
        .join(" ")
    ).not.toMatch(/leaf curl|thrips|mite|wilting|wet patch|nitrogen/i);
    expect(parsed.bookings).toContainEqual(
      expect.objectContaining({
        id: "SCD-2432",
        farmId: "farm-ramesh-paddy",
        service: "spray",
        status: "confirmed",
      })
    );
    for (const farm of parsed.farms) {
      expect(farm).not.toHaveProperty("transplantedDaysAgo");
      expect(farm).not.toHaveProperty("stage");
      expect(farm).not.toHaveProperty("irrigation");
    }
    for (const account of parsed.accounts) {
      const farmIds = new Set(account.farmIds);
      expect(
        parsed.alerts.filter((alert) => alert.active && farmIds.has(alert.farmId)).length
      ).toBeGreaterThanOrEqual(3);
      expect(parsed.notifications.filter((item) => farmIds.has(item.farmId))).toHaveLength(6);
    }
  });

  it("parses and validates the JSON block from Markdown", () => {
    const parsed = parseDemoSeed(
      `Seed data follows.\n\n\`\`\`json\n${JSON.stringify(seed)}\n\`\`\``
    );

    expect(parsed.accounts[0]?.id).toBe("farmer-1");
    expect(parsed.reports[0]?.breakdown.reduce((sum, item) => sum + item.percent, 0)).toBe(100);
  });

  it("rejects reports whose health breakdown does not add up", () => {
    const invalidSeed = {
      ...seed,
      reports: seed.reports.map((report) => ({
        ...report,
        breakdown: report.breakdown.map((item, index) =>
          index === 0 ? { ...item, percent: item.percent - 1 } : item
        ),
      })),
    };

    expect(() => parseDemoSeed(`\`\`\`json\n${JSON.stringify(invalidSeed)}\n\`\`\``)).toThrow(
      "health percentages must total 100"
    );
  });

  it("rejects reports whose health acres do not add up to the field area", () => {
    const invalidSeed = {
      ...seed,
      reports: seed.reports.map((report) => ({
        ...report,
        breakdown: report.breakdown.map((item, index) =>
          index === 0 ? { ...item, acres: item.acres - 0.1 } : item
        ),
      })),
    };

    expect(() => parseDemoSeed(`\`\`\`json\n${JSON.stringify(invalidSeed)}\n\`\`\``)).toThrow(
      "health acres must total the farm area"
    );
  });
});

describe("Smart Crop Doctor browser storage", () => {
  it("loads the Markdown seed when there are no saved changes", () => {
    const state = loadDemoState(new MemoryStorage(), seed);

    expect(state.currentAccountId).toBeNull();
    expect(state.farms).toHaveLength(1);
  });

  it("round-trips saved state and resets back to the seed baseline", () => {
    const storage = new MemoryStorage();
    const changed = { ...createInitialDemoState(seed), currentAccountId: "farmer-1" };

    saveDemoState(storage, changed);
    expect(loadDemoState(storage, seed).currentAccountId).toBe("farmer-1");

    resetDemoState(storage);
    expect(loadDemoState(storage, seed).currentAccountId).toBeNull();
  });

  it("migrates older saved reports and refreshes seeded report content", () => {
    const storage = new MemoryStorage();
    const initialState = createInitialDemoState(seed);
    const legacyState = {
      ...initialState,
      currentAccountId: "farmer-1",
      reports: initialState.reports.map((report) => {
        const legacyReport = { ...report };
        Reflect.deleteProperty(legacyReport, "healthScoreLabel");
        Reflect.deleteProperty(legacyReport, "healthScoreUnit");
        Reflect.deleteProperty(legacyReport, "areaEstimateOnly");
        return { ...legacyReport, headline: "Outdated saved report" };
      }),
    };
    storage.setItem("smart-crop-doctor-farmer:v1", JSON.stringify(legacyState));

    const updatedSeed: DemoSeed = {
      ...seed,
      reports: seed.reports.map((report) => ({
        ...report,
        healthScoreLabel: "Visual estimate",
        healthScoreUnit: "%",
        areaEstimateOnly: true,
        headline: "Current seeded report",
      })),
    };
    const loaded = loadDemoState(storage, updatedSeed);

    expect(loaded.currentAccountId).toBe("farmer-1");
    expect(loaded.reports[0]).toMatchObject({
      healthScoreLabel: "Visual estimate",
      healthScoreUnit: "%",
      areaEstimateOnly: true,
      headline: "Current seeded report",
    });
  });

  it("adds newly seeded farms and bookings to saved accounts", () => {
    const storage = new MemoryStorage();
    const saved = createInitialDemoState(seed);
    saved.currentAccountId = "farmer-1";
    saveDemoState(storage, saved);

    const updatedSeed: DemoSeed = {
      ...seed,
      accounts: seed.accounts.map((account) => ({
        ...account,
        farmIds: [...account.farmIds, "farm-new"],
      })),
      farms: [
        ...seed.farms,
        {
          ...seed.farms[0]!,
          id: "farm-new",
          name: "North Paddy Plot",
          crop: "Paddy",
          reportId: undefined,
        },
      ],
      bookings: [
        {
          id: "SCD-2432",
          farmId: "farm-new",
          service: "spray",
          status: "confirmed",
          date: "2026-12-10",
          slot: "Morning · 9–12",
          scanTypes: [],
          purpose: "Crop protection",
          areaAcres: 2,
          price: 1500,
          product: "Agronomist to recommend",
          note: "",
          pilot: "Anil Kumar",
          timeline: [{ status: "confirmed", at: "2026-12-04 11:00" }],
        },
      ],
    };

    const loaded = loadDemoState(storage, updatedSeed);

    expect(loaded.currentAccountId).toBe("farmer-1");
    expect(loaded.accounts[0]?.farmIds).toContain("farm-new");
    expect(loaded.farms.map((farm) => farm.id)).toContain("farm-new");
    expect(loaded.bookings.map((booking) => booking.id)).toContain("SCD-2432");
  });

  it("removes legacy crop details from saved browser data", () => {
    const storage = new MemoryStorage();
    const legacyState = {
      ...createInitialDemoState(seed),
      farms: seed.farms.map((farm) => ({
        ...farm,
        transplantedDaysAgo: 40,
        stage: "Flowering",
        irrigation: "Drip",
      })),
    };
    storage.setItem("smart-crop-doctor-farmer:v1", JSON.stringify(legacyState));

    const loaded = loadDemoState(storage, seed);

    for (const farm of loaded.farms) {
      expect(farm).not.toHaveProperty("transplantedDaysAgo");
      expect(farm).not.toHaveProperty("stage");
      expect(farm).not.toHaveProperty("irrigation");
    }
  });

  it("surfaces invalid saved state instead of silently replacing it", () => {
    const storage = new MemoryStorage();
    storage.setItem("smart-crop-doctor-farmer:v1", "{broken");

    expect(() => loadDemoState(storage, seed)).toThrow("Saved account information is unreadable");
  });
});
