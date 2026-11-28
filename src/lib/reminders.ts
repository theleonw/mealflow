import { LocalNotifications, type LocalNotificationSchema } from "@capacitor/local-notifications";
import { isNativeApp } from "./native";

// Reminders are local notifications scheduled on the phone itself: no push server, no account
// needed. Choices are kept per device in localStorage.
export type ReminderKey = "water" | "meals" | "weeklyPlan" | "pantry";
export type ReminderSettings = Record<ReminderKey, boolean>;

const STORAGE_KEY = "mealflow:reminders";
export const DEFAULT_REMINDERS: ReminderSettings = {
  water: false,
  meals: false,
  weeklyPlan: false,
  pantry: false,
};

export const REMINDER_OPTIONS: { key: ReminderKey; title: string; detail: string }[] = [
  { key: "water", title: "Tomar agua", detail: "Todos los días a las 11:00 y a las 16:00." },
  { key: "meals", title: "Registrar comidas", detail: "Todos los días a las 13:30 y a las 20:00." },
  { key: "weeklyPlan", title: "Planear la semana", detail: "Los domingos a las 18:00." },
  {
    key: "pantry",
    title: "Despensa por vencer",
    detail: "A las 9:00 del día antes de que venza un alimento.",
  },
];

// Fixed id ranges so a reschedule can cancel exactly what MealFlow created.
const FIXED: Record<Exclude<ReminderKey, "pantry">, LocalNotificationSchema[]> = {
  water: [
    {
      id: 101,
      title: "Hora de hidratarte 💧",
      body: "Un vaso de agua y sigues en tu flow.",
      schedule: { on: { hour: 11, minute: 0 }, allowWhileIdle: true },
    },
    {
      id: 102,
      title: "¿Ya tomaste agua? 💧",
      body: "Registra tu vaso en MealFlow.",
      schedule: { on: { hour: 16, minute: 0 }, allowWhileIdle: true },
    },
  ],
  meals: [
    {
      id: 201,
      title: "¿Qué almorzaste? 🥗",
      body: "Regístralo en segundos con una foto.",
      schedule: { on: { hour: 13, minute: 30 }, allowWhileIdle: true },
    },
    {
      id: 202,
      title: "Cierra tu día 🍽️",
      body: "Anota tu cena y revisa tus calorías de hoy.",
      schedule: { on: { hour: 20, minute: 0 }, allowWhileIdle: true },
    },
  ],
  // weekday: 1 is Sunday.
  weeklyPlan: [
    {
      id: 301,
      title: "Planea tu semana 🗓️",
      body: "Arma tu menú y tu lista de compras en MealFlow.",
      schedule: { on: { weekday: 1, hour: 18, minute: 0 }, allowWhileIdle: true },
    },
  ],
};
const PANTRY_ID_START = 1000;
const PANTRY_MAX = 40;

export function readReminderSettings(): ReminderSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw
      ? { ...DEFAULT_REMINDERS, ...(JSON.parse(raw) as Partial<ReminderSettings>) }
      : DEFAULT_REMINDERS;
  } catch {
    return DEFAULT_REMINDERS;
  }
}

function writeReminderSettings(settings: ReminderSettings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    /* private mode: settings last until the app closes */
  }
}

/** Asks for notification permission (iOS, Android 13+). Returns whether it was granted. */
export async function ensureNotificationPermission(): Promise<boolean> {
  if (!isNativeApp()) return false;
  let status = await LocalNotifications.checkPermissions();
  if (status.display === "prompt" || status.display === "prompt-with-rationale") {
    status = await LocalNotifications.requestPermissions();
  }
  return status.display === "granted";
}

type PantryItem = { id: string; name: string; expires_on: string | null };

/** Pantry reminders: 9:00 the day before each item expires, for items still in the future. */
export function pantryReminders(pantry: PantryItem[], now = new Date()): LocalNotificationSchema[] {
  return pantry
    .filter((item) => item.expires_on)
    .map((item) => {
      const [y = 0, m = 1, d = 1] = item.expires_on!.split("-").map(Number);
      return { item, at: new Date(y, m - 1, d - 1, 9, 0, 0) };
    })
    .filter(({ at }) => at.getTime() > now.getTime())
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, PANTRY_MAX)
    .map(({ item, at }, index) => ({
      id: PANTRY_ID_START + index,
      title: `${item.name} vence mañana`,
      body: "Úsalo hoy: el Chef IA te sugiere una receta.",
      schedule: { at, allowWhileIdle: true },
      extra: { route: "/ai-chef" },
    }));
}

/** Cancels MealFlow's reminders and schedules the enabled ones again. */
export async function applyReminders(settings: ReminderSettings, pantry: PantryItem[]) {
  if (!isNativeApp()) return;
  writeReminderSettings(settings);
  const pending = await LocalNotifications.getPending();
  if (pending.notifications.length) {
    await LocalNotifications.cancel({
      notifications: pending.notifications.map(({ id }) => ({ id })),
    });
  }
  const next: LocalNotificationSchema[] = [];
  if (settings.water) next.push(...FIXED.water);
  if (settings.meals) next.push(...FIXED.meals);
  if (settings.weeklyPlan) next.push(...FIXED.weeklyPlan);
  if (settings.pantry) next.push(...pantryReminders(pantry));
  if (next.length) await LocalNotifications.schedule({ notifications: next });
}

export async function cancelAllReminders() {
  if (!isNativeApp()) return;
  await applyReminders(DEFAULT_REMINDERS, []);
}
