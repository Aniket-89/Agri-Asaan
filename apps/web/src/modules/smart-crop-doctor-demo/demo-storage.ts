import {
  createInitialDemoState,
  demoStateSchema,
  type DemoSeed,
  type DemoState,
} from "./demo-model";

const STORAGE_KEY = "smart-crop-doctor-farmer:v1";

export type DemoStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function loadDemoState(storage: DemoStorage, seed: DemoSeed): DemoState {
  const saved = storage.getItem(STORAGE_KEY);
  if (saved === null) {
    return createInitialDemoState(seed);
  }

  let value: unknown;
  try {
    value = JSON.parse(saved);
  } catch (error) {
    throw new Error("Saved account information is unreadable.", {
      cause: error,
    });
  }

  const result = demoStateSchema.safeParse(value);
  if (!result.success) {
    throw new Error(`Saved account information is invalid. ${result.error.message}`);
  }

  return mergeSeedRecords(result.data, seed);
}

function mergeByKey<T>(saved: T[], seed: T[], getKey: (item: T) => string): T[] {
  const savedKeys = new Set(saved.map(getKey));
  return [...saved, ...seed.filter((item) => !savedKeys.has(getKey(item)))];
}

function mergeById<T extends { id: string }>(saved: T[], seed: T[]): T[] {
  return mergeByKey(saved, seed, (item) => item.id);
}

function mergeSeededReports(saved: DemoState["reports"], seed: DemoSeed["reports"]) {
  const savedById = new Map(saved.map((report) => [report.id, report]));
  const seedIds = new Set(seed.map((report) => report.id));

  return [
    ...seed.map((report) => ({ ...savedById.get(report.id), ...report })),
    ...saved.filter((report) => !seedIds.has(report.id)),
  ];
}

function mergeSeedRecords(saved: DemoState, seed: DemoSeed): DemoState {
  const accounts = mergeById(saved.accounts, seed.accounts).map((account) => {
    const seedAccount = seed.accounts.find((item) => item.id === account.id);
    if (!seedAccount) return account;

    return {
      ...account,
      farmIds: [...new Set([...account.farmIds, ...seedAccount.farmIds])],
    };
  });

  return demoStateSchema.parse({
    ...saved,
    accounts,
    farms: mergeById(saved.farms, seed.farms),
    reports: mergeSeededReports(saved.reports, seed.reports),
    bookings: mergeById(saved.bookings, seed.bookings),
    alerts: mergeById(saved.alerts, seed.alerts),
    notifications: mergeById(saved.notifications, seed.notifications),
    weather: mergeByKey(saved.weather, seed.weather, (item) => item.farmId),
  });
}

export function saveDemoState(storage: DemoStorage, state: DemoState): void {
  const result = demoStateSchema.safeParse(state);
  if (!result.success) {
    throw new Error(`Your changes could not be saved: ${result.error.message}`);
  }

  storage.setItem(STORAGE_KEY, JSON.stringify(result.data));
}

export function resetDemoState(storage: DemoStorage): void {
  storage.removeItem(STORAGE_KEY);
}
