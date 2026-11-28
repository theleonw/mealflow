import { useEffect, useState } from "react";
import { Footprints, Flame, HeartPulse, Scale } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { useIsNativeApp } from "@/lib/native";
import {
  connectHealth,
  disconnectHealth,
  healthEnabled,
  healthName,
  openHealthSettings,
  readTodayActivity,
  type HealthEntry,
  type TodayActivity,
} from "@/lib/health";
import { useMealFlow } from "./mealflow-provider";

import { t } from "@/lib/i18n";
import { nativePlatform } from "@/lib/native";
export function useHealthEntries(): HealthEntry[] {
  const { nutrition, water } = useMealFlow();
  return [
    ...nutrition.map((n) => ({
      id: `food:${n.id}`,
      kind: "food" as const,
      value: Math.round(n.calories * n.servings),
      date: n.log_date,
    })),
    ...water.map((w) => ({
      id: `water:${w.id}`,
      kind: "water" as const,
      value: w.amount_ml,
      date: w.log_date,
    })),
  ];
}

/** Profile card: link Apple Health / Health Connect. Only shown inside the phone app. */
export function HealthLink() {
  const native = useIsNativeApp();
  const entries = useHealthEntries();
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [today, setToday] = useState<TodayActivity | null>(null);

  useEffect(() => {
    if (!native) return;
    const enabled = healthEnabled();
    setOn(enabled);
    if (enabled)
      void readTodayActivity()
        .then(setToday)
        .catch(() => undefined);
  }, [native]);

  if (!native) return null;
  const name = healthName();

  async function toggle(next: boolean) {
    setBusy(true);
    try {
      if (!next) {
        disconnectHealth();
        setOn(false);
        setToday(null);
        toast(t("MealFlow will no longer send data to {name}.", { name }));
        return;
      }
      const result = await connectHealth(entries);
      if (result === "connected") {
        setOn(true);
        setToday(await readTodayActivity());
        toast.success(t("Connected to {name}", { name }));
      } else if (result === "unavailable") {
        toast.error(
          nativePlatform() === "ios"
            ? t("Apple Health is not available on this device.")
            : t("Install Health Connect from Google Play and try again."),
        );
      } else {
        toast.error(t("Allow access in {name} to connect MealFlow.", { name }));
        await openHealthSettings().catch(() => undefined);
      }
    } catch {
      toast.error(t("We could not connect to {name}.", { name }));
    } finally {
      setBusy(false);
    }
  }

  const stat = (icon: React.ReactNode, label: string, value: string) => (
    <div className="flex items-center gap-2 text-sm">
      {icon}
      <span className="subtle">{label}</span>
      <strong className="ml-auto">{value}</strong>
    </div>
  );

  return (
    <div className="stat-card mt-6">
      <label className="flex items-center justify-between gap-4">
        <span>
          <strong className="section-title flex items-center gap-2">
            <HeartPulse className="text-primary" size={18} />
            {name}
          </strong>
          <span className="subtle block mt-1">
            {t("Reads your steps, active calories and weight. Sends the meals and water you log.")}
          </span>
        </span>
        <Switch
          checked={on}
          disabled={busy}
          onCheckedChange={(v) => void toggle(v)}
          aria-label={t("Connect to {name}", { name })}
        />
      </label>
      {on && today && (
        <div className="grid gap-2 mt-4">
          {stat(<Footprints size={16} />, t("Steps today"), today.steps?.toLocaleString() ?? "—")}
          {stat(
            <Flame size={16} />,
            t("Active calories today"),
            today.activeCalories != null ? `${today.activeCalories} kcal` : "—",
          )}
          {stat(
            <Scale size={16} />,
            t("Latest weight"),
            today.weightKg != null ? `${today.weightKg} kg` : "—",
          )}
        </div>
      )}
    </div>
  );
}
