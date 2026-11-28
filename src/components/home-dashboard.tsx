import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CalendarDays,
  Droplets,
  Dumbbell,
  Flame,
  Plus,
  Scale,
  Target,
  TrendingDown,
  TrendingUp,
  Trophy,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useMealFlow } from "./mealflow-provider";
import { readStoredPlan } from "@/lib/nutrition-plan";
import { trend } from "@/lib/check-in";
import { upsertWeight, weightLogOf } from "@/lib/household";
import { todayKey } from "@/lib/mealflow";
import { locale, t } from "@/lib/i18n";

const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function lastDays(n: number) {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    out.push(dayKey(d));
  }
  return out;
}

/** Calories and macros: today's goal from the nutrition plan, or from the profile. */
export function useTargets() {
  const { user, preferences } = useMealFlow();
  const stored = readStoredPlan(user?.user_metadata);
  const calories = stored?.plan.calories || preferences?.calorie_goal || 2000;
  return {
    stored,
    calories,
    protein: stored?.plan.protein || Math.round((calories * 0.3) / 4),
    carbs: stored?.plan.carbs || Math.round((calories * 0.4) / 4),
    fat: stored?.plan.fat || Math.round((calories * 0.3) / 9),
    water: preferences?.water_goal || stored?.plan.waterMl || 2000,
  };
}

function Ring({ value, max, children }: { value: number; max: number; children: ReactNode }) {
  const R = 52;
  const C = 2 * Math.PI * R;
  const pct = max ? Math.min(1, value / max) : 0;
  const over = value > max;
  return (
    <div className="dash-ring">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r={R} className="dash-ring-track" />
        <circle
          cx="60"
          cy="60"
          r={R}
          className={`dash-ring-fill ${over ? "over" : ""}`}
          strokeDasharray={C}
          strokeDashoffset={C * (1 - pct)}
        />
      </svg>
      <div className="dash-ring-label">{children}</div>
    </div>
  );
}

function Bar({
  label,
  value,
  max,
  unit,
  tone,
}: {
  label: string;
  value: number;
  max: number;
  unit: string;
  tone: string;
}) {
  const pct = max ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="dash-bar">
      <div className="flex justify-between text-xs mb-1.5">
        <span className="font-semibold">{label}</span>
        <span className="subtle">
          {value} / {max} {unit}
        </span>
      </div>
      <div className="dash-bar-track">
        <span className={`dash-bar-fill ${tone}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/** Home: today's calories, macros, water, weight, week and streak. */
export function HomeDashboard({ onAddWater }: { onAddWater: (ml: number) => void }) {
  const { user, nutrition, water, meals, expenses, preferences, refresh, requireUser } =
    useMealFlow();
  const targets = useTargets();
  const today = todayKey();
  const fmt = (n: number) => n.toLocaleString(locale());

  const todayLogs = nutrition.filter((n) => n.log_date === today);
  const sum = (k: "calories" | "protein" | "carbs" | "fat") =>
    Math.round(todayLogs.reduce((n, v) => n + Number(v[k]) * Number(v.servings), 0));
  const eaten = sum("calories");
  const left = targets.calories - eaten;
  const waterToday = water.filter((w) => w.log_date === today).reduce((n, w) => n + w.amount_ml, 0);

  const week = useMemo(() => {
    const byDay = new Map<string, { kcal: number; protein: number }>();
    for (const n of nutrition) {
      const d = byDay.get(n.log_date) ?? { kcal: 0, protein: 0 };
      d.kcal += Number(n.calories) * Number(n.servings);
      d.protein += Number(n.protein) * Number(n.servings);
      byDay.set(n.log_date, d);
    }
    const days = lastDays(7).map((date) => ({
      date,
      ...(byDay.get(date) ?? { kcal: 0, protein: 0 }),
    }));
    let streak = 0;
    const back = lastDays(60).reverse();
    for (let i = 0; i < back.length; i++) {
      const has = (byDay.get(back[i]!)?.kcal ?? 0) > 0;
      if (has) streak++;
      else if (i > 0) break; // today may still be empty
    }
    const logged = days.filter((d) => d.kcal > 0);
    const avg = logged.length
      ? Math.round(logged.reduce((n, d) => n + d.kcal, 0) / logged.length)
      : 0;
    const avgProtein = logged.length
      ? Math.round(logged.reduce((n, d) => n + d.protein, 0) / logged.length)
      : 0;
    const onTarget = logged.filter(
      (d) => Math.abs(d.kcal - targets.calories) <= targets.calories * 0.1,
    ).length;
    return { days, streak, avg, avgProtein, onTarget, logged: logged.length };
  }, [nutrition, targets.calories]);

  // Body progress
  const log = weightLogOf(user);
  const smooth = trend(log);
  const current = smooth.at(-1)?.kg ?? null;
  const latest = [...log].sort((a, b) => a.date.localeCompare(b.date)).at(-1) ?? null;
  const start = targets.stored?.answers.weightKg ?? log[0]?.kg ?? null;
  const goal = targets.stored?.answers.targetWeightKg ?? null;
  const goalType = targets.stored?.answers.goal;
  const weekAgo =
    smooth.filter((e) => e.date <= lastDays(8)[0]!).at(-1)?.kg ?? smooth[0]?.kg ?? null;
  const weekChange =
    current !== null && weekAgo !== null && smooth.length > 1 ? current - weekAgo : null;
  const progress =
    start !== null && goal !== null && current !== null && start !== goal
      ? Math.max(0, Math.min(1, (start - current) / (start - goal)))
      : null;
  const [busy, setBusy] = useState(false);

  async function logWeight(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!requireUser()) return;
    const form = e.currentTarget;
    const kg = Number(String(new FormData(form).get("kg")).replace(",", "."));
    if (!(kg >= 30 && kg <= 350)) {
      toast.error(t("Enter your weight in kg."));
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({
      data: { weight_log: upsertWeight(log, { date: today, kg }) },
    });
    setBusy(false);
    if (error) toast.error(t("Could not save your weight."));
    else {
      form.reset();
      await refresh();
      toast.success(t("Weight logged"));
    }
  }

  const spark = useMemo(() => {
    const pts = smooth.slice(-30);
    if (pts.length < 2) return null;
    const ys = pts.map((p) => p.kg);
    const lo = Math.min(...ys, goal ?? Infinity) - 0.5;
    const hi = Math.max(...ys, goal ?? -Infinity) + 0.5;
    const x = (i: number) => (i / (pts.length - 1)) * 300;
    const y = (v: number) => 70 - ((v - lo) / (hi - lo)) * 64;
    return {
      line: pts.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.kg).toFixed(1)}`).join(" "),
      goalY: goal !== null ? y(goal) : null,
    };
  }, [smooth, goal]);

  const plannedToday = meals.filter((m) => m.meal_date === today).length;
  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
  weekStart.setHours(0, 0, 0, 0);
  const spent = expenses
    .filter((e) => new Date(e.expense_date + "T12:00:00") >= weekStart)
    .reduce((n, e) => n + e.amount, 0);
  const budget = preferences?.weekly_budget || 120;
  const money = (n: number) =>
    new Intl.NumberFormat(locale(), {
      style: "currency",
      currency: preferences?.currency || "USD",
      maximumFractionDigits: 0,
    }).format(n);
  const maxKcal = Math.max(targets.calories * 1.2, ...week.days.map((d) => d.kcal));
  const weekday = (date: string) =>
    new Date(date + "T12:00:00").toLocaleDateString(locale(), { weekday: "narrow" });

  return (
    <div className="dash">
      <section className="dash-card dash-today">
        <div className="dash-head">
          <h2 className="section-title">{t("Today")}</h2>
          <Link to="/tracker" className="dash-link">
            {t("Log food")} <ArrowRight size={14} />
          </Link>
        </div>
        <div className="dash-today-body">
          <Ring value={eaten} max={targets.calories}>
            <strong>{fmt(Math.abs(left))}</strong>
            <span>{left >= 0 ? t("kcal left") : t("kcal over")}</span>
          </Ring>
          <div className="grid gap-3 min-w-0 flex-1">
            <div className="dash-kcal-row">
              <span>
                <Flame size={14} /> {t("Eaten")} <strong>{fmt(eaten)}</strong>
              </span>
              <span>
                <Target size={14} /> {t("Goal")} <strong>{fmt(targets.calories)}</strong>
              </span>
            </div>
            <Bar
              label={t("Protein")}
              value={sum("protein")}
              max={targets.protein}
              unit="g"
              tone="protein"
            />
            <Bar
              label={t("Carbs")}
              value={sum("carbs")}
              max={targets.carbs}
              unit="g"
              tone="carbs"
            />
            <Bar label={t("Fat")} value={sum("fat")} max={targets.fat} unit="g" tone="fat" />
          </div>
        </div>
        {!targets.stored && (
          <Link to="/onboarding" className="dash-hint">
            {t("These are default goals. Build your nutrition plan to get yours.")}{" "}
            <ArrowRight size={14} />
          </Link>
        )}
      </section>

      <section className="dash-card dash-body">
        <div className="dash-head">
          <h2 className="section-title flex items-center gap-2">
            <Scale size={18} className="text-primary" />
            {t("Your progress")}
          </h2>
          {weekChange !== null && (
            <span
              className={`dash-chip ${(goalType === "gain" ? weekChange >= 0 : weekChange <= 0) ? "good" : ""}`}
            >
              {weekChange <= 0 ? <TrendingDown size={14} /> : <TrendingUp size={14} />}
              {weekChange > 0 ? "+" : ""}
              {weekChange.toFixed(1)} kg {t("this week")}
            </span>
          )}
        </div>
        <div className="dash-weights">
          <div>
            <span className="subtle text-xs">{t("Starting")}</span>
            <strong>{start !== null ? `${start} kg` : "—"}</strong>
          </div>
          <div className="dash-weight-now">
            <span className="subtle text-xs">{t("Now (trend)")}</span>
            <strong>{current !== null ? `${current.toFixed(1)} kg` : "—"}</strong>
          </div>
          <div>
            <span className="subtle text-xs">{t("Goal")}</span>
            <strong>{goal !== null ? `${goal} kg` : "—"}</strong>
          </div>
        </div>
        {progress !== null && (
          <div className="mt-3">
            <div className="dash-bar-track">
              <span
                className="dash-bar-fill protein"
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
            <p className="subtle text-xs mt-1.5">
              {t("{n}% of the way to your goal", { n: Math.round(progress * 100) })}
            </p>
          </div>
        )}
        {spark ? (
          <svg
            viewBox="0 0 300 74"
            className="dash-spark"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {spark.goalY !== null && (
              <line x1="0" x2="300" y1={spark.goalY} y2={spark.goalY} className="dash-spark-goal" />
            )}
            <path d={spark.line} className="dash-spark-line" />
          </svg>
        ) : (
          <p className="subtle text-sm mt-3">
            {t(
              "Weigh yourself a few mornings a week. We smooth out daily water swings to show your real trend.",
            )}
          </p>
        )}
        <form onSubmit={logWeight} className="dash-weigh">
          <input
            name="kg"
            className="field"
            inputMode="decimal"
            placeholder={
              latest ? t("Today: {kg} kg?", { kg: latest.kg }) : t("Today's weight (kg)")
            }
            aria-label={t("Today's weight (kg)")}
          />
          <Button disabled={busy}>
            <Plus />
            {t("Log")}
          </Button>
        </form>
      </section>

      <section className="dash-card dash-week">
        <div className="dash-head">
          <h2 className="section-title">{t("Last 7 days")}</h2>
          <span className="dash-chip good">
            <Trophy size={14} />
            {t("{n}-day streak", { n: week.streak })}
          </span>
        </div>
        <div
          className="dash-bars"
          role="img"
          aria-label={t("Calories per day for the last 7 days")}
        >
          <span
            className="dash-goal-line"
            style={{ bottom: `${(targets.calories / maxKcal) * 100}%` }}
          />
          {week.days.map((d) => (
            <div key={d.date} className="dash-col">
              <span
                className={`dash-col-fill ${d.kcal > targets.calories * 1.1 ? "over" : d.kcal ? "" : "empty"}`}
                style={{ height: `${Math.max(3, (d.kcal / maxKcal) * 100)}%` }}
                title={`${fmt(Math.round(d.kcal))} kcal`}
              />
              <span className="dash-col-day">{weekday(d.date)}</span>
            </div>
          ))}
        </div>
        <div className="dash-week-stats">
          <div>
            <span className="subtle text-xs">{t("Average")}</span>
            <strong>{week.avg ? `${fmt(week.avg)} kcal` : "—"}</strong>
          </div>
          <div>
            <span className="subtle text-xs">{t("Protein / day")}</span>
            <strong>{week.avgProtein ? `${week.avgProtein} g` : "—"}</strong>
          </div>
          <div>
            <span className="subtle text-xs">{t("On target")}</span>
            <strong>
              {week.onTarget}/{week.logged || 0}
            </strong>
          </div>
        </div>
      </section>

      <div className="dash-tiles">
        <div className="dash-tile">
          <span className="stat-icon">
            <Droplets size={17} />
          </span>
          <p className="subtle text-xs">{t("Water")}</p>
          <strong className="dash-tile-value">
            {(waterToday / 1000).toLocaleString(locale(), { maximumFractionDigits: 1 })} /{" "}
            {(targets.water / 1000).toLocaleString(locale(), { maximumFractionDigits: 1 })} L
          </strong>
          <div className="dash-bar-track mt-2">
            <span
              className="dash-bar-fill water"
              style={{ width: `${Math.min(100, (waterToday / targets.water) * 100)}%` }}
            />
          </div>
          <button type="button" className="dash-tile-action" onClick={() => onAddWater(250)}>
            <Plus size={13} /> 250 ml
          </button>
        </div>
        <Link to="/meal-planner" className="dash-tile">
          <span className="stat-icon">
            <CalendarDays size={17} />
          </span>
          <p className="subtle text-xs">{t("Meals planned today")}</p>
          <strong className="dash-tile-value">{plannedToday}</strong>
          <span className="subtle text-[11px]">{t("Open your planner")}</span>
        </Link>
        <Link to="/tracker" className="dash-tile">
          <span className="stat-icon">
            <Dumbbell size={17} />
          </span>
          <p className="subtle text-xs">{t("Protein left")}</p>
          <strong className="dash-tile-value">
            {Math.max(0, targets.protein - sum("protein"))} g
          </strong>
          <span className="subtle text-[11px]">{t("of {n} g today", { n: targets.protein })}</span>
        </Link>
        <Link to="/budget" className="dash-tile">
          <span className="stat-icon">
            <Wallet size={17} />
          </span>
          <p className="subtle text-xs">{t("Weekly spending")}</p>
          <strong className="dash-tile-value">{money(spent)}</strong>
          <span className="subtle text-[11px]">
            {t("of {amount} budget", { amount: money(budget) })}
          </span>
        </Link>
      </div>
    </div>
  );
}
