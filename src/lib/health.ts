import { t } from "@/lib/i18n";
import type { HealthDataType } from "@capgo/capacitor-health";
import { isNativeApp, nativePlatform } from "./native";

// Apple Health (iOS) and Health Connect (Android; it replaced Google Fit, which Google shut
// down). MealFlow reads steps, active calories and weight, and writes the meals and water the
// user logs. The link is per device and off until the user turns it on in Profile.
export const HEALTH_READ: HealthDataType[] = ["steps", "calories", "weight"];
export const HEALTH_WRITE: HealthDataType[] = ["dietaryEnergyConsumed", "dietaryWater"];

const STORAGE_KEY = "mealflow:health";
type Stored = { enabled: boolean; synced: string[] };

export const healthName = () => (nativePlatform() === "ios" ? t("Apple Health") : "Health Connect");

function read(): Stored {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw
      ? { enabled: false, synced: [], ...(JSON.parse(raw) as Partial<Stored>) }
      : { enabled: false, synced: [] };
  } catch {
    return { enabled: false, synced: [] };
  }
}

function write(value: Stored) {
  try {
    // Keep the list short: only recent entries can still be new.
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...value, synced: value.synced.slice(-500) }),
    );
  } catch {
    /* storage unavailable */
  }
}

export const healthEnabled = () => isNativeApp() && read().enabled;

async function plugin() {
  const { Health } = await import("@capgo/capacitor-health");
  return Health;
}

export type HealthEntry = { id: string; kind: "food" | "water"; value: number; date: string };

/** Asks for access. Entries already logged are marked as sent, so turning it on never duplicates history. */
export async function connectHealth(
  existing: HealthEntry[],
): Promise<"connected" | "unavailable" | "denied"> {
  if (!isNativeApp()) return "unavailable";
  const Health = await plugin();
  const { available } = await Health.isAvailable();
  if (!available) return "unavailable";
  const status = await Health.requestAuthorization({ read: HEALTH_READ, write: HEALTH_WRITE });
  if (!status.writeAuthorized.length && !status.readAuthorized.length) return "denied";
  write({ enabled: true, synced: existing.map((e) => e.id) });
  return "connected";
}

export function disconnectHealth() {
  write({ enabled: false, synced: [] });
}

function sampleDate(date: string): string {
  const today = new Date();
  const [y = 0, m = 1, d = 1] = date.split("-").map(Number);
  const sameDay = today.getFullYear() === y && today.getMonth() + 1 === m && today.getDate() === d;
  return (sameDay ? today : new Date(y, m - 1, d, 12)).toISOString();
}

/** Sends meals (kcal) and water (L) logged since the last sync. */
export async function syncToHealth(entries: HealthEntry[]) {
  const stored = read();
  if (!isNativeApp() || !stored.enabled) return;
  const done = new Set(stored.synced);
  const fresh = entries.filter((e) => !done.has(e.id) && e.value > 0);
  if (!fresh.length) return;
  const Health = await plugin();
  for (const entry of fresh) {
    try {
      await Health.saveSample(
        entry.kind === "food"
          ? {
              dataType: "dietaryEnergyConsumed",
              value: entry.value,
              startDate: sampleDate(entry.date),
            }
          : {
              dataType: "dietaryWater",
              value: entry.value / 1000,
              startDate: sampleDate(entry.date),
            },
      );
      done.add(entry.id);
    } catch {
      /* permission revoked or store busy: try again next time */
    }
  }
  write({ enabled: true, synced: [...done] });
}

export type TodayActivity = {
  steps: number | null;
  activeCalories: number | null;
  weightKg: number | null;
};

/** Today's steps and active calories, and the latest weight, from the phone's health app. */
export async function readTodayActivity(): Promise<TodayActivity> {
  const Health = await plugin();
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const range = {
    startDate: start.toISOString(),
    endDate: new Date().toISOString(),
    bucket: "day" as const,
  };
  const total = async (dataType: HealthDataType) => {
    try {
      const { samples } = await Health.queryAggregated({ ...range, dataType, aggregation: "sum" });
      return samples.length ? Math.round(samples.reduce((n, s) => n + s.value, 0)) : null;
    } catch {
      return null;
    }
  };
  let weightKg: number | null = null;
  try {
    const { samples } = await Health.readSamples({
      dataType: "weight",
      startDate: new Date(Date.now() - 180 * 86400000).toISOString(),
      endDate: new Date().toISOString(),
      limit: 1,
    });
    weightKg = samples[0] ? Math.round(samples[0].value * 10) / 10 : null;
  } catch {
    /* no access */
  }
  return { steps: await total("steps"), activeCalories: await total("calories"), weightKg };
}

export async function openHealthSettings() {
  if (nativePlatform() === "android") await (await plugin()).openHealthConnectSettings();
}
