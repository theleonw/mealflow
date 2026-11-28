import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  Crown,
  RefreshCw,
  Scale,
  Sparkles,
  Trash2,
  TrendingDown,
  TrendingUp,
  Users,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { buildPlan, readStoredPlan, type StoredPlan } from "@/lib/nutrition-plan";
import { savePlan } from "@/lib/save-plan";
import { hasPremiumAccess } from "@/lib/premium";
import { addDays, buildWeekPlan, dayTotals } from "@/lib/week-plan";
import { checkIn } from "@/lib/check-in";
import {
  combinedAllergies,
  householdOf,
  upsertWeight,
  weightLogOf,
  type Member,
} from "@/lib/household";
import { todayKey } from "@/lib/mealflow";
import { useMealFlow } from "./mealflow-provider";
import { useAllRecipes } from "./food-features";

import { t } from "@/lib/i18n";
function Locked({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="stat-card flex flex-wrap items-center gap-4">
      <span className="survey-option-icon">
        <Crown size={20} />
      </span>
      <div className="flex-1 min-w-48">
        <p className="font-semibold">{title}</p>
        <p className="subtle mt-0.5">{children}</p>
      </div>
      <Button asChild variant="outline">
        <Link to="/premium">{t("See Premium")}</Link>
      </Button>
    </div>
  );
}

function NeedsPlan({ title }: { title: string }) {
  return (
    <div className="stat-card flex flex-wrap items-center gap-4">
      <span className="survey-option-icon">
        <Sparkles size={20} />
      </span>
      <div className="flex-1 min-w-48">
        <p className="font-semibold">{title}</p>
        <p className="subtle mt-0.5">
          {t("Answer the nutrition survey first so we know your targets.")}
        </p>
      </div>
      <Button asChild>
        <Link to="/onboarding">{t("Start the survey")}</Link>
      </Button>
    </div>
  );
}

/** Meal Planner: fill the next 7 days from the user's plan, budget, allergies and household. */
export function WeekPlanner({ day }: { day: string }) {
  const { user, meals, preferences, refresh, requireUser } = useMealFlow();
  const recipes = useAllRecipes();
  const [busy, setBusy] = useState(false);
  const stored = readStoredPlan(user?.user_metadata);
  const household = householdOf(user);
  const target = stored?.plan.calories ?? preferences?.calorie_goal ?? 2000;
  const proteinTarget = stored?.plan.protein ?? Math.round((target * 0.25) / 4);
  const dayMeals = meals
    .filter((m) => m.meal_date === day)
    .map((m) => ({ recipeKey: m.recipe_key, servings: Number(m.servings) }));
  const totals = dayTotals(dayMeals, recipes);

  async function generate() {
    const u = requireUser();
    if (!u || !stored) return;
    setBusy(true);
    const start = todayKey();
    const a = stored.answers;
    const plan = buildWeekPlan({
      recipes,
      startDate: start,
      calories: stored.plan.calories,
      protein: stored.plan.protein,
      mealsPerDay: a.mealsPerDay,
      diet: preferences?.diet ?? a.diet,
      allergies: combinedAllergies(preferences?.allergies ?? a.allergies, household),
      dislikes: a.dislikes,
      budgetLevel: a.budgetLevel,
      cookingMinutes: a.cookingMinutes,
      seed: Date.now() % 100000,
    });
    if (!plan.length) {
      setBusy(false);
      toast.error(
        t("No recipes match all your allergies and diet yet. Try relaxing your dislikes."),
      );
      return;
    }
    const end = addDays(start, 6);
    const del = await supabase
      .from("meal_entries")
      .delete()
      .eq("user_id", u.id)
      .gte("meal_date", start)
      .lte("meal_date", end);
    const ins = del.error
      ? del
      : await supabase.from("meal_entries").insert(
          plan.map((p) => ({
            user_id: u.id,
            recipe_key: p.recipeKey,
            meal_date: p.date,
            meal_type: p.mealType,
            servings: p.servings,
          })),
        );
    setBusy(false);
    if (ins.error) {
      toast.error(t("Could not save your week. Please try again."));
      return;
    }
    await refresh();
    toast.success(t("Your week is planned. Next: build the shopping list."));
  }

  if (!user) return null;
  if (!hasPremiumAccess(user))
    return (
      <Locked title={t("Plan my week automatically")}>
        {t("Premium builds 7 days of meals that hit your calories and protein within your budget.")}
      </Locked>
    );
  if (!stored) return <NeedsPlan title={t("Plan my week automatically")} />;

  const pct = (v: number, t: number) => Math.min(100, Math.round((v / Math.max(1, t)) * 100));
  return (
    <div className="stat-card mb-6 grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-semibold flex items-center gap-2">
            <Wand2 size={18} className="text-primary" /> {t("Your week, planned for you")}
          </p>
          <p className="subtle mt-0.5">
            {stored.plan.calories} {t("kcal ·")} {stored.plan.protein} {t("g protein ·")}{" "}
            {t(`${stored.answers.budgetLevel} budget`)}
            {household.length ? ` · ${t("{n} people", { n: household.length + 1 })}` : ""}
          </p>
        </div>
        <Button disabled={busy} onClick={() => void generate()} className="gap-2">
          <RefreshCw size={16} className={busy ? "animate-spin" : ""} />
          {busy
            ? t("Planning…")
            : meals.some((m) => m.meal_date >= todayKey())
              ? t("Re-plan next 7 days")
              : t("Plan next 7 days")}
        </Button>
      </div>
      {dayMeals.length > 0 && (
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <div className="flex justify-between">
              <span className="subtle">{t("Calories this day")}</span>
              <strong>
                {Math.round(totals.calories)} / {target}
              </strong>
            </div>
            <div className="h-1.5 rounded-full bg-secondary overflow-hidden mt-1.5">
              <div
                className="h-full bg-primary rounded-full"
                style={{ width: `${pct(totals.calories, target)}%` }}
              />
            </div>
          </div>
          <div>
            <div className="flex justify-between">
              <span className="subtle">{t("Protein")}</span>
              <strong>
                {Math.round(totals.protein)} / {proteinTarget} g
              </strong>
            </div>
            <div className="h-1.5 rounded-full bg-secondary overflow-hidden mt-1.5">
              <div
                className="h-full bg-primary rounded-full"
                style={{ width: `${pct(totals.protein, proteinTarget)}%` }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Nutrition: weigh-ins and the weekly adaptive calorie check-in. */
export function CheckInCard() {
  const { user, nutrition, preferences, refresh, requireUser } = useMealFlow();
  const [busy, setBusy] = useState(false);
  const stored = readStoredPlan(user?.user_metadata);
  const log = weightLogOf(user);
  const intake = useMemo(() => {
    const byDay = new Map<string, number>();
    for (const n of nutrition)
      byDay.set(n.log_date, (byDay.get(n.log_date) ?? 0) + Number(n.calories) * Number(n.servings));
    return [...byDay].map(([date, calories]) => ({ date, calories }));
  }, [nutrition]);

  if (!user) return null;
  if (!hasPremiumAccess(user))
    return (
      <Locked title={t("Weekly check-ins")}>
        {t("Premium adjusts your calories every week from your weigh-ins and food log.")}
      </Locked>
    );
  if (!stored) return <NeedsPlan title={t("Weekly check-ins")} />;

  const a = stored.answers;
  const goalRate = a.goal === "lose" ? -a.rate : a.goal === "gain" ? a.rate : 0;
  const floor = a.sex === "male" ? 1500 : 1200;
  const result = checkIn(log, intake, goalRate, stored.plan.calories, floor);
  const last = log.at(-1);

  async function logWeight(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!requireUser()) return;
    const kg = Number(new FormData(e.currentTarget).get("kg"));
    if (!(kg >= 30 && kg <= 350)) {
      toast.error(t("Enter your weight in kg."));
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({
      data: { weight_log: upsertWeight(log, { date: todayKey(), kg }) },
    });
    setBusy(false);
    if (error) toast.error(t("Could not save your weight."));
    else {
      (e.target as HTMLFormElement).reset();
      await refresh();
      toast.success(t("Weight logged"));
    }
  }

  async function apply() {
    const u = requireUser();
    if (!u || !result.suggestedCalories || !stored) return;
    setBusy(true);
    const answers = { ...stored.answers, weightKg: result.trendKg ?? stored.answers.weightKg };
    const next: StoredPlan = {
      ...stored,
      createdAt: new Date().toISOString(),
      answers,
      plan: buildPlan(answers, result.suggestedCalories),
    };
    const error = await savePlan(u, next);
    setBusy(false);
    if (error) toast.error(t("Could not update your targets."));
    else {
      await refresh();
      toast.success(t("New target: {n} kcal", { n: next.plan.calories }));
    }
  }

  const diff = result.suggestedCalories ? result.suggestedCalories - stored.plan.calories : 0;
  return (
    <section className="stat-card mb-8 grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <p className="font-semibold flex items-center gap-2">
          <Scale size={18} className="text-primary" /> {t("Weekly check-in")}
        </p>
        {last && (
          <span className="subtle">
            {t("Last:")} {last.kg} {t("kg ·")} {last.date}
          </span>
        )}
      </div>
      <form onSubmit={logWeight} className="flex gap-2">
        <input
          name="kg"
          type="number"
          inputMode="decimal"
          step="0.1"
          min="30"
          max="350"
          placeholder={t("Today's weight (kg)")}
          className="field flex-1 min-w-0"
          required
        />
        <Button disabled={busy}>{t("Log")}</Button>
      </form>
      {!result.enoughData ? (
        <p className="subtle">
          {result.reason}{" "}
          {t("Weigh yourself each morning, and log your meals, for the most accurate adjustment.")}
        </p>
      ) : (
        <div className="grid gap-3">
          <div className="grid grid-cols-3 gap-2 text-sm">
            <div>
              <span className="subtle block">{t("Trend weight")}</span>
              <strong>
                {result.trendKg} {t("kg")}
              </strong>
            </div>
            <div>
              <span className="subtle block">{t("Per week")}</span>
              <strong className="flex items-center gap-1">
                {(result.weeklyChangeKg ?? 0) <= 0 ? (
                  <TrendingDown size={14} />
                ) : (
                  <TrendingUp size={14} />
                )}
                {result.weeklyChangeKg} {t("kg")}
              </strong>
            </div>
            <div>
              <span className="subtle block">{t("Expenditure")}</span>
              <strong>{result.expenditure ? `${result.expenditure} kcal` : "—"}</strong>
            </div>
          </div>
          <p className="text-sm">
            {diff === 0
              ? t("You are on track. Keep your current target.")
              : goalRate === 0
                ? t("We suggest {kcal} kcal a day ({diff}) to keep your weight.", {
                    kcal: result.suggestedCalories ?? "",
                    diff: `${diff > 0 ? "+" : ""}${diff}`,
                  })
                : t(
                    "We suggest {kcal} kcal a day ({diff}) to stay on your goal of {rate} kg per week.",
                    {
                      kcal: result.suggestedCalories ?? "",
                      diff: `${diff > 0 ? "+" : ""}${diff}`,
                      rate: Math.abs(goalRate),
                    },
                  )}
            {result.method === "rate" && t(" Log your meals for a more precise estimate.")}
          </p>
          {diff !== 0 && (
            <Button disabled={busy} onClick={() => void apply()}>
              {t("Apply new targets")}
            </Button>
          )}
        </div>
      )}
      {preferences && (
        <p className="subtle text-xs">
          {t("Current target:")} {stored.plan.calories} {t("kcal · P")} {stored.plan.protein} g · C{" "}
          {stored.plan.carbs} g · F {stored.plan.fat} g
        </p>
      )}
    </section>
  );
}

/** Profile: household members whose allergies apply everywhere. */
export function HouseholdCard() {
  const { user, refresh, requireUser } = useMealFlow();
  const [busy, setBusy] = useState(false);
  const members = householdOf(user);
  if (!user) return null;
  if (!hasPremiumAccess(user))
    return (
      <Locked title={t("Family mode")}>
        {t("Premium plans for everyone at home: one budget, everyone's allergies.")}
      </Locked>
    );

  async function save(next: Member[]) {
    if (!requireUser()) return;
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ data: { household: next } });
    setBusy(false);
    if (error) toast.error(t("Could not update your household."));
    else await refresh();
  }
  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name") || "").trim();
    if (!name) return;
    const allergies = String(f.get("allergies") || "")
      .split(",")
      .map((a) => a.trim().toLowerCase())
      .filter(Boolean);
    (e.target as HTMLFormElement).reset();
    await save([...members, { id: crypto.randomUUID(), name, allergies }]);
    toast.success(t("{name} added. Their allergies now apply to every plan.", { name }));
  }

  return (
    <section className="stat-card mb-8 grid gap-4">
      <div>
        <p className="font-semibold flex items-center gap-2">
          <Users size={18} className="text-primary" /> {t("Family mode")}
        </p>
        <p className="subtle mt-0.5">
          {t(
            members.length
              ? "Everyone's allergies are excluded from recipes, plans and the AI Chef. The shopping list is sized for {n} people."
              : "Everyone's allergies are excluded from recipes, plans and the AI Chef. The shopping list is sized for 1 person.",
            { n: members.length + 1 },
          )}
        </p>
      </div>
      {members.map((m) => (
        <div key={m.id} className="list-row">
          <div>
            <strong>{m.name}</strong>
            <p className="subtle">
              {m.allergies.length
                ? t("Allergies: {list}", { list: m.allergies.map((a) => t(a)).join(", ") })
                : t("No allergies")}
            </p>
          </div>
          <Button
            size="icon"
            variant="ghost"
            aria-label={t("Remove {name}", { name: m.name })}
            disabled={busy}
            onClick={() => void save(members.filter((x) => x.id !== m.id))}
          >
            <Trash2 />
          </Button>
        </div>
      ))}
      {members.length < 8 && (
        <form onSubmit={add} className="grid grid-cols-1 sm:grid-cols-[1fr_1.4fr_auto] gap-2">
          <input name="name" className="field" placeholder={t("Name")} maxLength={30} required />
          <input
            name="allergies"
            className="field"
            placeholder={t("Allergies, separated by commas")}
          />
          <Button disabled={busy}>{t("Add")}</Button>
        </form>
      )}
    </section>
  );
}
