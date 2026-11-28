import { useEffect } from "react";
import { useRouter } from "@tanstack/react-router";
import { App } from "@capacitor/app";
import { LocalNotifications } from "@capacitor/local-notifications";
import { isNativeApp, nativePlatform } from "@/lib/native";
import { applyReminders, readReminderSettings } from "@/lib/reminders";
import { useMealFlow } from "./mealflow-provider";
import { useHealthEntries } from "./health-link";
import { syncToHealth } from "@/lib/health";

/** Wires the store apps to the phone: back button, notification taps, pantry reminders. Renders nothing. */
export function NativeBridge() {
  const router = useRouter();
  const { pantry } = useMealFlow();

  useEffect(() => {
    if (!isNativeApp()) return;
    document.documentElement.classList.add("native-app", `native-${nativePlatform()}`);
    const back = App.addListener("backButton", ({ canGoBack }) => {
      if (canGoBack) router.history.back();
      else void App.exitApp();
    });
    const tap = LocalNotifications.addListener(
      "localNotificationActionPerformed",
      ({ notification }) => {
        const route = (notification.extra as { route?: string } | undefined)?.route;
        void router.navigate({ to: route && route.startsWith("/") ? route : "/" });
      },
    );
    return () => {
      void back.then((l) => l.remove());
      void tap.then((l) => l.remove());
    };
  }, [router]);

  // Keep "pantry about to expire" reminders in step with the pantry.
  const pantryKey = pantry.map((p) => `${p.id}:${p.expires_on}`).join("|");
  useEffect(() => {
    if (!isNativeApp()) return;
    const settings = readReminderSettings();
    if (settings.pantry) void applyReminders(settings, pantry).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pantryKey]);

  // Send newly logged meals and water to Apple Health / Health Connect when linked.
  const entries = useHealthEntries();
  const entriesKey = entries.map((e) => e.id).join("|");
  useEffect(() => {
    if (!isNativeApp()) return;
    void syncToHealth(entries).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entriesKey]);

  return null;
}
