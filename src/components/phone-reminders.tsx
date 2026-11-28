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

import { t } from "@/lib/i18n";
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
        toast.error(t("Turn on MealFlow notifications in your phone settings."));
        return;
      }
      const next = { ...settings, [key]: on };
      await applyReminders(next, pantry);
      setSettings(next);
      toast.success(on ? t("Reminder on") : t("Reminder off"));
    } catch {
      toast.error(t("We could not schedule the reminder."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stat-card mb-6">
      <h2 className="section-title flex items-center gap-2">
        <BellRing className="text-primary" size={18} />
        {t("Reminders on your phone")}
      </h2>
      <p className="subtle mt-1 mb-4">
        {t("They arrive even when the app is closed. Turn them off anytime.")}
      </p>
      <div className="grid gap-4">
        {REMINDER_OPTIONS.map((option) => (
          <label key={option.key} className="flex items-center justify-between gap-4">
            <span>
              <strong className="text-sm">{t(option.title)}</strong>
              <span className="subtle block">{t(option.detail)}</span>
            </span>
            <Switch
              checked={settings[option.key]}
              disabled={busy}
              onCheckedChange={(on) => void toggle(option.key, on)}
              aria-label={t(option.title)}
            />
          </label>
        ))}
      </div>
    </div>
  );
}
