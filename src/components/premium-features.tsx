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
        <Link to="/premium">See Premium</Link>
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
        <p className="subtle mt-0.5">Answer the nutrition survey first so we know your targets.</p>
      </div>
      <Button asChild>
        <Link to="/onboarding">Start the survey</Link>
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
      toast.error("No recipes match all your allergies and diet yet. Try relaxing your dislikes.");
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
      toast.error("Could not save your week. Please try again.");
      return;
    }
    await refresh();
    toast.success("Your week is planned. Next: build the shopping list.");
  }

  if (!user) return null;
  if (!hasPremiumAccess(user))
    return (
      <Locked title="Plan my week automatically">
        Premium builds 7 days of meals that hit your calories and protein within your budget.
      </Locked>
    );
  if (!stored) return <NeedsPlan title="Plan my week automatically" />;

  const pct = (v: number, t: number) => Math.min(100, Math.round((v / Math.max(1, t)) * 100));
  return (
    <div className="stat-card mb-6 grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-semibold flex items-center gap-2">
            <Wand2 size={18} className="text-primary" /> Your week, planned for you
          </p>
          <p className="subtle mt-0.5">
            {stored.plan.calories} kcal · {stored.plan.protein} g protein ·{" "}
            {stored.answers.budgetLevel} budget
            {household.length ? ` · ${household.length + 1} people` : ""}
          </p>
        </div>
        <Button disabled={busy} onClick={() => void generate()} className="gap-2">
          <RefreshCw size={16} className={busy ? "animate-spin" : ""} />
          {busy
            ? "Planning…"
            : meals.some((m) => m.meal_date >= todayKey())
              ? "Re-plan next 7 days"
              : "Plan next 7 days"}
        </Button>
      </div>
      {dayMeals.length > 0 && (
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <div className="flex justify-between">
              <span className="subtle">Calories this day</span>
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
              <span className="subtle">Protein</span>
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
      <Locked title="Weekly check-ins">
        Premium adjusts your calories every week from your weigh-ins and food log.
      </Locked>
    );
  if (!stored) return <NeedsPlan title="Weekly check-ins" />;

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
      toast.error("Enter your weight in kg.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({
      data: { weight_log: upsertWeight(log, { date: todayKey(), kg }) },
    });
    setBusy(false);
    if (error) toast.error("Could not save your weight.");
    else {
      (e.target as HTMLFormElement).reset();
      await refresh();
      toast.success("Weight logged");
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
    if (error) toast.error("Could not update your targets.");
    else {
      await refresh();
      toast.success(`New target: ${next.plan.calories} kcal`);
    }
  }

  const diff = result.suggestedCalories ? result.suggestedCalories - stored.plan.calories : 0;
  return (
    <section className="stat-card mb-8 grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <p className="font-semibold flex items-center gap-2">
          <Scale size={18} className="text-primary" /> Weekly check-in
        </p>
        {last && (
          <span className="subtle">
            Last: {last.kg} kg · {last.date}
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
          placeholder="Today's weight (kg)"
          className="field flex-1 min-w-0"
          required
        />
        <Button disabled={busy}>Log</Button>
      </form>
      {!result.enoughData ? (
        <p className="subtle">
          {result.reason} Weigh yourself each morning, and log your meals, for the most accurate
          adjustment.
        </p>
      ) : (
        <div className="grid gap-3">
          <div className="grid grid-cols-3 gap-2 text-sm">
            <div>
              <span className="subtle block">Trend weight</span>
              <strong>{result.trendKg} kg</strong>
            </div>
            <div>
              <span className="subtle block">Per week</span>
              <strong className="flex items-center gap-1">
                {(result.weeklyChangeKg ?? 0) <= 0 ? (
                  <TrendingDown size={14} />
                ) : (
                  <TrendingUp size={14} />
                )}
                {result.weeklyChangeKg} kg
              </strong>
            </div>
            <div>
              <span className="subtle block">Expenditure</span>
              <strong>{result.expenditure ? `${result.expenditure} kcal` : "—"}</strong>
            </div>
          </div>
          <p className="text-sm">
            {diff === 0
              ? "You are on track. Keep your current target."
              : `We suggest ${result.suggestedCalories} kcal a day (${diff > 0 ? "+" : ""}${diff}) to stay on your goal of ${goalRate === 0 ? "maintaining" : `${Math.abs(goalRate)} kg per week`}.`}
            {result.method === "rate" && " Log your meals for a more precise estimate."}
          </p>
          {diff !== 0 && (
            <Button disabled={busy} onClick={() => void apply()}>
              Apply new targets
            </Button>
          )}
        </div>
      )}
      {preferences && (
        <p className="subtle text-xs">
          Current target: {stored.plan.calories} kcal · P {stored.plan.protein} g · C{" "}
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
      <Locked title="Family mode">
        Premium plans for everyone at home: one budget, everyone's allergies.
      </Locked>
    );

  async function save(next: Member[]) {
    if (!requireUser()) return;
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ data: { household: next } });
    setBusy(false);
    if (error) toast.error("Could not update your household.");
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
    toast.success(`${name} added. Their allergies now apply to every plan.`);
  }

  return (
    <section className="stat-card mb-8 grid gap-4">
      <div>
        <p className="font-semibold flex items-center gap-2">
          <Users size={18} className="text-primary" /> Family mode
        </p>
        <p className="subtle mt-0.5">
          Everyone's allergies are excluded from recipes, plans and the AI Chef. The shopping list
          is sized for {members.length + 1} {members.length ? "people" : "person"}.
        </p>
      </div>
      {members.map((m) => (
        <div key={m.id} className="list-row">
          <div>
            <strong>{m.name}</strong>
            <p className="subtle">
              {m.allergies.length ? `Allergies: ${m.allergies.join(", ")}` : "No allergies"}
            </p>
          </div>
          <Button
            size="icon"
            variant="ghost"
            aria-label={`Remove ${m.name}`}
            disabled={busy}
            onClick={() => void save(members.filter((x) => x.id !== m.id))}
          >
            <Trash2 />
          </Button>
        </div>
      ))}
      {members.length < 8 && (
        <form onSubmit={add} className="grid grid-cols-1 sm:grid-cols-[1fr_1.4fr_auto] gap-2">
          <input name="name" className="field" placeholder="Name" maxLength={30} required />
          <input name="allergies" className="field" placeholder="Allergies, separated by commas" />
          <Button disabled={busy}>Add</Button>
        </form>
      )}
    </section>
  );
}
