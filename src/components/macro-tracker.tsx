import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Flame, Sparkles, Target, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMealFlow } from "./mealflow-provider";
import { FoodLog } from "./food-features";
import { todayKey } from "@/lib/mealflow";
import { readStoredPlan } from "@/lib/nutrition-plan";
import { addDays } from "@/lib/week-plan";
import { sumLogs, weekSummary } from "@/lib/macro-tracker";

import { t, locale } from "@/lib/i18n";
const round = (n: number) => Math.round(n);

function Ring({
  value,
  target,
  size,
  stroke,
  color,
  children,
}: {
  value: number;
  target: number;
  size: number;
  stroke: number;
  color: string;
  children: React.ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = target > 0 ? Math.min(1, value / target) : 0;
  const over = target > 0 && value > target * 1.05;
  return (
    <div className="tracker-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--secondary)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={over ? "var(--destructive)" : color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${c * pct} ${c}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: "stroke-dasharray .4s ease" }}
        />
      </svg>
      <div className="tracker-ring-label">{children}</div>
    </div>
  );
}

function dayLabel(date: string) {
  const today = todayKey();
  if (date === today) return t("Today");
  if (date === addDays(today, -1)) return t("Yesterday");
  return new Date(date + "T12:00:00").toLocaleDateString(locale(), {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export function MacroTracker() {
  const { user, nutrition, preferences } = useMealFlow();
  const [date, setDate] = useState(todayKey());
  const stored = readStoredPlan(user?.user_metadata);
  const kcalGoal = stored?.plan.calories ?? preferences?.calorie_goal ?? 2000;
  // Without a plan, fall back to a balanced 25/45/30 split of the calorie goal.
  const goals = {
    protein: stored?.plan.protein ?? round((kcalGoal * 0.25) / 4),
    carbs: stored?.plan.carbs ?? round((kcalGoal * 0.45) / 4),
    fat: stored?.plan.fat ?? round((kcalGoal * 0.3) / 9),
  };
  const totals = sumLogs(nutrition.filter((n) => n.log_date === date));
  const left = round(kcalGoal - totals.kcal);
  const week = weekSummary(nutrition, date, kcalGoal);
  const maxBar = Math.max(kcalGoal * 1.25, ...week.days.map((d) => d.kcal));
  const macros = [
    { key: "protein", name: "Protein", color: "oklch(0.63 0.19 25)" },
    { key: "carbs", name: "Carbs", color: "oklch(0.76 0.15 75)" },
    { key: "fat", name: "Fat", color: "var(--water)" },
  ] as const;

  return (
    <div className="tracker">
      <div className="tracker-date">
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("Previous day")}
          onClick={() => setDate(addDays(date, -1))}
        >
          <ChevronLeft />
        </Button>
        <strong>{dayLabel(date)}</strong>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("Next day")}
          disabled={date >= todayKey()}
          onClick={() => setDate(addDays(date, 1))}
        >
          <ChevronRight />
        </Button>
      </div>

      <section className="tracker-hero stat-card">
        <Ring value={totals.kcal} target={kcalGoal} size={180} stroke={14} color="var(--primary)">
          <span className="tracker-big">{Math.abs(left).toLocaleString()}</span>
          <span className="subtle">{left >= 0 ? t("kcal left") : t("kcal over")}</span>
        </Ring>
        <div className="tracker-hero-stats">
          <div>
            <span className="subtle">{t("Eaten")}</span>
            <strong>{round(totals.kcal).toLocaleString()}</strong>
          </div>
          <div>
            <span className="subtle">{t("Goal")}</span>
            <strong>{kcalGoal.toLocaleString()}</strong>
          </div>
        </div>
        <div className="tracker-macros">
          {macros.map((m) => {
            const v = totals[m.key];
            const g = goals[m.key];
            const rest = round(g - v);
            return (
              <div key={m.key} className="tracker-macro">
                <Ring value={v} target={g} size={84} stroke={8} color={m.color}>
                  <strong className="text-sm">{round(v)}</strong>
                  <span className="subtle text-[10px]">/ {g} g</span>
                </Ring>
                <span className="font-semibold text-sm mt-2">{t(m.name)}</span>
                <span className="subtle text-xs">
                  {rest >= 0 ? t("{n} g left", { n: rest }) : t("{n} g over", { n: -rest })}
                </span>
              </div>
            );
          })}
        </div>
        {!stored && (
          <Link to="/onboarding" className="tracker-plan-hint">
            <Sparkles size={16} />{" "}
            {t("These are default targets. Build your plan for personal macros.")}
          </Link>
        )}
      </section>

      <FoodLog date={date} onDateChange={setDate} title={t("What you ate")} />

      <section className="stat-card">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 className="section-title">{t("Last 7 days")}</h2>
          <span className="subtle text-xs">
            {t("Goal")} {kcalGoal.toLocaleString()} {t("kcal")}
          </span>
        </div>
        <div
          className="tracker-week"
          role="img"
          aria-label={t("Calories per day for the last 7 days")}
        >
          <div
            className="tracker-goal-line"
            style={{ bottom: `calc(18px + (100% - 18px) * ${kcalGoal / maxBar})` }}
          />
          {week.days.map((d) => (
            <button
              type="button"
              key={d.date}
              className={`tracker-bar ${d.date === date ? "active" : ""}`}
              onClick={() => setDate(d.date)}
              aria-label={`${d.date}: ${round(d.kcal)} kcal`}
            >
              <span className="tracker-bar-track">
                <span
                  className={`tracker-bar-fill ${d.kcal > kcalGoal * 1.1 ? "over" : ""}`}
                  style={{ height: `${(d.kcal / maxBar) * 100}%` }}
                />
              </span>
              <span className="text-[10px] subtle">
                {new Date(d.date + "T12:00:00").toLocaleDateString(locale(), {
                  weekday: "narrow",
                })}
              </span>
            </button>
          ))}
        </div>
        <div className="tracker-week-stats">
          <div>
            <Flame size={16} className="text-primary" />
            <strong>{week.avg.kcal.toLocaleString()}</strong>
            <span className="subtle text-xs">{t("avg kcal")}</span>
          </div>
          <div>
            <Target size={16} className="text-primary" />
            <strong>{week.avg.protein} g</strong>
            <span className="subtle text-xs">{t("avg protein")}</span>
          </div>
          <div>
            <Trophy size={16} className="text-primary" />
            <strong>
              {week.onTarget}/{week.daysLogged || 0}
            </strong>
            <span className="subtle text-xs">{t("days on target")}</span>
          </div>
          <div>
            <Sparkles size={16} className="text-primary" />
            <strong>{week.streak}</strong>
            <span className="subtle text-xs">{t("day streak")}</span>
          </div>
        </div>
        <p className="subtle text-xs mt-3">
          {t("On target means within 10% of your calorie goal. Values are estimates.")}
        </p>
      </section>
    </div>
  );
}
