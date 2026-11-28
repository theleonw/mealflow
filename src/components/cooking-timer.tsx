import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { BellRing, Minus, Pause, Play, Plus, RotateCcw, Timer, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  MAX_TIMER_MINUTES,
  addTime,
  dismissAlarm,
  formatClock,
  markRinging,
  pauseTimer,
  resetTimer,
  resumeTimer,
  secondsLeft,
  setTimer,
  startTimer,
  useTimer,
} from "@/lib/timer";
import { SOUNDS, playSound, readSoundSettings, unlockAudio } from "@/lib/sounds";
import { t } from "@/lib/i18n";

const PRESETS = [1, 3, 5, 10, 15, 20, 30, 45, 60, 90, 120, 180];

/** Re-renders every half second while the timer runs. */
function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [active]);
  return now;
}

/** The full timer, on the Meal prep screen. */
export function CookingTimer() {
  const timer = useTimer();
  const running = !!timer.endAt;
  const now = useNow(running);
  const left = secondsLeft(timer, now);
  const progress = timer.total ? left / timer.total : 0;
  const sound = SOUNDS.find((s) => s.id === readSoundSettings().sound);
  const [hours, setHours] = useState("");
  const [minutes, setMinutes] = useState("");

  function custom(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const total = (Number(hours) || 0) * 3600 + (Number(minutes) || 0) * 60;
    if (total <= 0 || total > MAX_TIMER_MINUTES * 60) {
      toast.error(t("Choose between 1 minute and 10 hours."));
      return;
    }
    unlockAudio();
    startTimer(total);
    setHours("");
    setMinutes("");
  }

  const R = 92;
  const C = 2 * Math.PI * R;
  return (
    <section className="timer-card">
      <div className="flex items-center justify-between gap-3">
        <h2 className="section-title flex items-center gap-2">
          <Timer size={20} className="text-primary" />
          {t("Cooking timer")}
        </h2>
        <Link to="/settings" hash="sound" className="timer-sound">
          <Volume2 size={14} />
          {sound ? t(sound.name) : ""}
        </Link>
      </div>
      <div className="timer-dial" aria-live="polite">
        <svg viewBox="0 0 200 200" aria-hidden="true">
          <circle cx="100" cy="100" r={R} className="timer-track" />
          <circle
            cx="100"
            cy="100"
            r={R}
            className="timer-progress"
            strokeDasharray={C}
            strokeDashoffset={C * (1 - progress)}
          />
        </svg>
        <div className="timer-readout">
          <span className="timer-clock">{formatClock(left)}</span>
          {timer.label ? (
            <span className="subtle text-xs mt-1 line-clamp-1">{timer.label}</span>
          ) : null}
          {timer.ringing && <span className="timer-done">{t("Time's up!")}</span>}
        </div>
      </div>
      <div className="flex justify-center gap-2 mb-4">
        <Button variant="outline" size="sm" onClick={() => addTime(-60)} disabled={left < 60}>
          <Minus />1 {t("min")}
        </Button>
        <Button variant="outline" size="sm" onClick={() => addTime(60)}>
          <Plus />1 {t("min")}
        </Button>
        <Button variant="outline" size="sm" onClick={() => addTime(300)}>
          <Plus />5 {t("min")}
        </Button>
      </div>
      <div className="flex justify-center gap-2">
        {timer.ringing ? (
          <Button onClick={dismissAlarm} className="min-w-32">
            <BellRing />
            {t("Stop alarm")}
          </Button>
        ) : running ? (
          <Button onClick={pauseTimer} className="min-w-32">
            <Pause />
            {t("Pause")}
          </Button>
        ) : (
          <Button
            className="min-w-32"
            disabled={!left}
            onClick={() => {
              unlockAudio();
              if (timer.left === timer.total || !timer.total) startTimer(left, timer.label);
              else resumeTimer();
            }}
          >
            <Play />
            {timer.left && timer.left < timer.total ? t("Resume") : t("Start")}
          </Button>
        )}
        <Button variant="ghost" onClick={resetTimer} disabled={!timer.total && !timer.ringing}>
          <RotateCcw />
          {t("Reset")}
        </Button>
      </div>
      <p className="subtle text-xs mt-6 mb-2">{t("Quick times")}</p>
      <div className="timer-presets">
        {PRESETS.map((m) => (
          <button key={m} type="button" onClick={() => setTimer(m * 60)}>
            {m >= 60 ? `${m / 60} h` : `${m} ${t("min")}`}
          </button>
        ))}
      </div>
      <form onSubmit={custom} className="timer-custom">
        <label>
          {t("Hours")}
          <input
            className="field"
            inputMode="numeric"
            type="number"
            min={0}
            max={10}
            value={hours}
            onChange={(e) => setHours(e.target.value)}
            placeholder="0"
          />
        </label>
        <label>
          {t("Minutes")}
          <input
            className="field"
            inputMode="numeric"
            type="number"
            min={0}
            max={599}
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
            placeholder="25"
          />
        </label>
        <Button type="submit" variant="outline">
          <Play />
          {t("Start")}
        </Button>
      </form>
      <p className="subtle text-xs mt-4">
        {t("Up to 10 hours, and it keeps running if you change screens or close the app.")}
      </p>
    </section>
  );
}

/** Watches the timer from anywhere in the app: rings at zero and shows a small pill. */
export function TimerWatcher() {
  const timer = useTimer();
  const running = !!timer.endAt;
  const now = useNow(running);
  const left = secondsLeft(timer, now);
  const stop = useRef<() => void>(() => undefined);
  const path = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    if (running && left === 0) {
      // Ended long ago while the app was closed: the phone notification already rang.
      if (timer.endAt && Date.now() - timer.endAt > 120_000) {
        resetTimer();
        return;
      }
      markRinging();
      const s = readSoundSettings();
      stop.current = playSound(s.sound, s.volume, s.repeat);
      toast(t("Your cooking timer is finished."), {
        id: "timer-done",
        duration: 15000,
        description: timer.label || undefined,
        action: { label: t("Stop"), onClick: () => dismissAlarm() },
      });
    }
  }, [running, left, timer.label, timer.endAt]);

  useEffect(() => {
    if (!timer.ringing) {
      stop.current();
      stop.current = () => undefined;
      toast.dismiss("timer-done");
    }
  }, [timer.ringing]);

  if ((!running && !timer.ringing) || path === "/meal-prep") return null;
  return (
    <Link to="/meal-prep" className={`timer-pill ${timer.ringing ? "ringing" : ""}`}>
      {timer.ringing ? <BellRing size={16} /> : <Timer size={16} />}
      {timer.ringing ? t("Time's up!") : formatClock(left)}
    </Link>
  );
}
