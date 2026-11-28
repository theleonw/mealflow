import { useSyncExternalStore } from "react";
import { LocalNotifications } from "@capacitor/local-notifications";
import { isNativeApp } from "@/lib/native";
import { t } from "@/lib/i18n";

// One cooking timer for the whole app. It keeps running when you change screens or close
// the app: the end time is saved on the device, and the phone app also schedules a
// notification so the alarm still sounds in the background.

export const MAX_TIMER_MINUTES = 600;
const KEY = "mealflow-timer";
const NOTIFICATION_ID = 9100;

export type TimerState = {
  /** When it ends (ms since epoch) while running. */
  endAt: number | null;
  /** Seconds left while paused. */
  left: number;
  /** Seconds it was set to. */
  total: number;
  label: string;
  /** Set when it reached zero and the alarm has not been dismissed. */
  ringing: boolean;
};

const idle: TimerState = { endAt: null, left: 0, total: 0, label: "", ringing: false };
let state: TimerState = idle;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as TimerState | null;
    if (saved && typeof saved.total === "number") state = { ...idle, ...saved };
  } catch {
    /* start fresh */
  }
}

function set(next: TimerState) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* keep it for this visit */
  }
  listeners.forEach((l) => l());
}

export function getTimer(): TimerState {
  load();
  return state;
}

/** Seconds left right now. */
export function secondsLeft(s: TimerState = getTimer(), now = Date.now()) {
  if (s.endAt) return Math.max(0, Math.ceil((s.endAt - now) / 1000));
  return s.left;
}

async function schedule(endAt: number | null, label: string) {
  if (!isNativeApp()) return;
  try {
    await LocalNotifications.cancel({ notifications: [{ id: NOTIFICATION_ID }] });
    if (endAt && endAt > Date.now() + 1000)
      await LocalNotifications.schedule({
        notifications: [
          {
            id: NOTIFICATION_ID,
            title: t("Your cooking timer is finished."),
            body: label || t("Time to check the kitchen."),
            schedule: { at: new Date(endAt), allowWhileIdle: true },
            extra: { route: "/meal-prep" },
          },
        ],
      });
  } catch {
    /* notifications not allowed: the in-app alarm still works */
  }
}

export function startTimer(seconds: number, label = "") {
  const total = Math.min(MAX_TIMER_MINUTES * 60, Math.max(1, Math.round(seconds)));
  const endAt = Date.now() + total * 1000;
  set({ endAt, left: total, total, label, ringing: false });
  void schedule(endAt, label);
}

export function setTimer(seconds: number, label = "") {
  const total = Math.min(MAX_TIMER_MINUTES * 60, Math.max(0, Math.round(seconds)));
  set({ endAt: null, left: total, total, label, ringing: false });
  void schedule(null, label);
}

export function pauseTimer() {
  const s = getTimer();
  if (!s.endAt) return;
  set({ ...s, endAt: null, left: secondsLeft(s) });
  void schedule(null, s.label);
}

export function resumeTimer() {
  const s = getTimer();
  if (s.endAt || !s.left) return;
  const endAt = Date.now() + s.left * 1000;
  set({ ...s, endAt, ringing: false });
  void schedule(endAt, s.label);
}

/** Adds (or with a negative number, removes) time, running or paused. */
export function addTime(seconds: number) {
  const s = getTimer();
  const left = Math.min(MAX_TIMER_MINUTES * 60, Math.max(0, secondsLeft(s) + seconds));
  if (s.endAt) {
    const endAt = Date.now() + left * 1000;
    set({ ...s, endAt, total: Math.max(s.total, left), ringing: false });
    void schedule(endAt, s.label);
  } else set({ ...s, left, total: Math.max(s.total, left), ringing: false });
}

export function resetTimer() {
  set(idle);
  void schedule(null, "");
}

/** Called by the watcher when the time is up. */
export function markRinging() {
  set({ ...getTimer(), endAt: null, left: 0, ringing: true });
}

export function dismissAlarm() {
  set({ ...getTimer(), ringing: false });
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useTimer(): TimerState {
  return useSyncExternalStore(subscribe, getTimer, () => idle);
}

export function formatClock(total: number) {
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}
