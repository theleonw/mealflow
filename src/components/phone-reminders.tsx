import { useState } from "react";
import { BellRing } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { useIsNativeApp } from "@/lib/native";
import {
  REMINDER_OPTIONS,
  applyReminders,
  ensureNotificationPermission,
  readReminderSettings,
  type ReminderKey,
} from "@/lib/reminders";
import { useMealFlow } from "./mealflow-provider";

/** Reminder switches for the phone. Only shown inside the iOS/Android app. */
export function PhoneReminders() {
  const { pantry } = useMealFlow();
  const [settings, setSettings] = useState(readReminderSettings);
  const [busy, setBusy] = useState(false);
  const native = useIsNativeApp();
  if (!native) return null;

  async function toggle(key: ReminderKey, on: boolean) {
    setBusy(true);
    try {
      if (on && !(await ensureNotificationPermission())) {
        toast.error("Activa las notificaciones de MealFlow en los ajustes del teléfono.");
        return;
      }
      const next = { ...settings, [key]: on };
      await applyReminders(next, pantry);
      setSettings(next);
      toast.success(on ? "Recordatorio activado" : "Recordatorio desactivado");
    } catch {
      toast.error("No pudimos programar el recordatorio.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stat-card mb-6">
      <h2 className="section-title flex items-center gap-2">
        <BellRing className="text-primary" size={18} />
        Recordatorios en tu teléfono
      </h2>
      <p className="subtle mt-1 mb-4">
        Llegan aunque la app esté cerrada. Puedes apagarlos cuando quieras.
      </p>
      <div className="grid gap-4">
        {REMINDER_OPTIONS.map((option) => (
          <label key={option.key} className="flex items-center justify-between gap-4">
            <span>
              <strong className="text-sm">{option.title}</strong>
              <span className="subtle block">{option.detail}</span>
            </span>
            <Switch
              checked={settings[option.key]}
              disabled={busy}
              onCheckedChange={(on) => void toggle(option.key, on)}
              aria-label={option.title}
            />
          </label>
        ))}
      </div>
    </div>
  );
}
