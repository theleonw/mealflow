import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Droplets,
  Flame,
  Leaf,
  PiggyBank,
  ShieldAlert,
  Sparkles,
  Target,
  Wheat,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  activityLevels,
  buildPlan,
  commonAllergens,
  type Diet,
  type StoredPlan,
  type SurveyAnswers,
} from "@/lib/nutrition-plan";
import { savePlan, writePendingPlan } from "@/lib/save-plan";
import { useMealFlow } from "./mealflow-provider";

import { t } from "@/lib/i18n";
const diets: { id: Diet; detail: string }[] = [
  { id: "Balanced", detail: "A bit of everything" },
  { id: "High-protein", detail: "Training or building muscle" },
  { id: "Mediterranean", detail: "Olive oil, fish, legumes, vegetables" },
  { id: "Vegetarian", detail: "No meat or fish" },
  { id: "Vegan", detail: "No animal products" },
  { id: "Pescatarian", detail: "Fish, but no meat" },
  { id: "Lactose-free", detail: "No milk products" },
  { id: "Gluten-free", detail: "No wheat, barley or rye" },
  { id: "Low-sodium", detail: "Less salt" },
];

const currencies = ["COP", "USD", "MXN", "EUR", "GBP", "CAD"];

const defaults: SurveyAnswers = {
  name: "",
  goal: "lose",
  rate: 0.5,
  sex: "female",
  age: 28,
  heightCm: 165,
  weightKg: 70,
  targetWeightKg: null,
  pregnant: false,
  activity: "light",
  trainingDays: 3,
  diet: "Balanced",
  allergies: [],
  dislikes: "",
  mealsPerDay: 3,
  cookingMinutes: 30,
  cookingSkill: "intermediate",
  currency: "COP",
  weeklyBudget: 250000,
  householdSize: 1,
  budgetLevel: "moderate",
  shoppingPerWeek: 1,
};

type Step = {
  id: string;
  section: string;
  title: string;
  subtitle?: string;
  skip?: (a: SurveyAnswers) => boolean;
  valid?: (a: SurveyAnswers) => boolean;
  body: ReactNode;
};

function Option({
  selected,
  onClick,
  title,
  detail,
  icon,
}: {
  selected: boolean;
  onClick: () => void;
  title: string;
  detail?: string;
  icon?: ReactNode;
}) {
  return (
    <button
      type="button"
      className={`survey-option ${selected ? "selected" : ""}`}
      aria-pressed={selected}
      onClick={onClick}
    >
      {icon && <span className="survey-option-icon">{icon}</span>}
      <span className="min-w-0 flex-1 text-left">
        <span className="block font-semibold">{t(title)}</span>
        {detail && <span className="block subtle mt-0.5">{t(detail)}</span>}
      </span>
      <span className="survey-check">{selected && <Check size={14} />}</span>
    </button>
  );
}

function NumberField({
  value,
  onChange,
  unit,
  min,
  max,
  step = 1,
}: {
  value: number;
  onChange: (n: number) => void;
  unit: string;
  min: number;
  max: number;
  step?: number;
}) {
  return (
    <div className="survey-number">
      <button
        type="button"
        aria-label={t("Less")}
        onClick={() => onChange(Math.max(min, +(value - step).toFixed(2)))}
      >
        −
      </button>
      <label>
        <input
          type="number"
          inputMode="decimal"
          value={Number.isFinite(value) ? value : ""}
          min={min}
          max={max}
          step={step}
          onChange={(e) => onChange(Number(e.target.value))}
        />
        <span>{unit}</span>
      </label>
      <button
        type="button"
        aria-label={t("More")}
        onClick={() => onChange(Math.min(max, +(value + step).toFixed(2)))}
      >
        +
      </button>
    </div>
  );
}

export function Onboarding() {
  const navigate = useNavigate();
  const { user, refresh } = useMealFlow();
  const [a, setA] = useState<SurveyAnswers>(defaults);
  const [index, setIndex] = useState(0);
  const [other, setOther] = useState("");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const set = <K extends keyof SurveyAnswers>(key: K, value: SurveyAnswers[K]) =>
    setA((prev) => ({ ...prev, [key]: value }));
  const money = (n: number) => {
    try {
      return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: a.currency,
        maximumFractionDigits: a.currency === "COP" ? 0 : 2,
      }).format(n);
    } catch {
      return `${n.toFixed(0)} ${a.currency}`;
    }
  };
  const toggleAllergy = (name: string) =>
    set(
      "allergies",
      a.allergies.includes(name) ? a.allergies.filter((x) => x !== name) : [...a.allergies, name],
    );
  const rates =
    a.goal === "lose"
      ? [
          { rate: 0.25, title: "Gentle", detail: "About 0.25 kg a week. Easiest to stick with." },
          { rate: 0.5, title: "Standard", detail: "About 0.5 kg a week. A good balance." },
          { rate: 0.75, title: "Fast", detail: "About 0.75 kg a week. Harder; more hunger." },
        ]
      : [
          { rate: 0.1, title: "Lean gain", detail: "About 0.1 kg a week. Minimal fat gain." },
          { rate: 0.25, title: "Standard", detail: "About 0.25 kg a week." },
          { rate: 0.4, title: "Fast", detail: "About 0.4 kg a week. More fat gain." },
        ];

  const steps: Step[] = [
    {
      id: "name",
      section: "About you",
      title: "What should we call you?",
      valid: (x) => x.name.trim().length > 0,
      body: (
        <input
          className="survey-input"
          autoFocus
          placeholder={t("Your name")}
          value={a.name}
          onChange={(e) => set("name", e.target.value)}
          maxLength={40}
        />
      ),
    },
    {
      id: "goal",
      section: "Your goal",
      title: "What is your main goal?",
      subtitle: "You can change it anytime.",
      body: (
        <div className="survey-options">
          <Option
            selected={a.goal === "lose"}
            onClick={() => {
              set("goal", "lose");
              set("rate", 0.5);
            }}
            title={t("Lose fat")}
            detail="Eat a little less than you burn"
            icon={<Flame size={20} />}
          />
          <Option
            selected={a.goal === "maintain"}
            onClick={() => set("goal", "maintain")}
            title={t("Maintain weight")}
            detail="Eat better, keep your weight"
            icon={<Leaf size={20} />}
          />
          <Option
            selected={a.goal === "gain"}
            onClick={() => {
              set("goal", "gain");
              set("rate", 0.25);
            }}
            title={t("Build muscle")}
            detail="A small surplus plus training"
            icon={<Target size={20} />}
          />
        </div>
      ),
    },
    {
      id: "sex",
      section: "About you",
      title: "What sex should we use for your calculations?",
      subtitle: "Energy formulas differ slightly by biological sex.",
      body: (
        <div className="survey-options">
          <Option
            selected={a.sex === "female"}
            onClick={() => set("sex", "female")}
            title={t("Female")}
          />
          <Option
            selected={a.sex === "male"}
            onClick={() => set("sex", "male")}
            title={t("Male")}
          />
        </div>
      ),
    },
    {
      id: "pregnant",
      section: "About you",
      title: "Are you pregnant or breastfeeding?",
      subtitle: "We never plan a calorie deficit in that case.",
      skip: (x) => x.sex !== "female",
      body: (
        <div className="survey-options">
          <Option selected={!a.pregnant} onClick={() => set("pregnant", false)} title={t("No")} />
          <Option selected={a.pregnant} onClick={() => set("pregnant", true)} title={t("Yes")} />
        </div>
      ),
    },
    {
      id: "age",
      section: "About you",
      title: "How old are you?",
      valid: (x) => x.age >= 13 && x.age <= 100,
      body: (
        <NumberField
          value={a.age}
          onChange={(n) => set("age", n)}
          unit="years"
          min={13}
          max={100}
        />
      ),
    },
    {
      id: "height",
      section: "Your body",
      title: "How tall are you?",
      valid: (x) => x.heightCm >= 120 && x.heightCm <= 230,
      body: (
        <NumberField
          value={a.heightCm}
          onChange={(n) => set("heightCm", n)}
          unit="cm"
          min={120}
          max={230}
        />
      ),
    },
    {
      id: "weight",
      section: "Your body",
      title: "What do you weigh today?",
      subtitle: "Weigh yourself in the morning for the most accurate number.",
      valid: (x) => x.weightKg >= 35 && x.weightKg <= 300,
      body: (
        <NumberField
          value={a.weightKg}
          onChange={(n) => set("weightKg", n)}
          unit="kg"
          min={35}
          max={300}
          step={0.5}
        />
      ),
    },
    {
      id: "target",
      section: "Your goal",
      title: "Do you have a target weight?",
      subtitle: "Optional. We use it to estimate when you could get there.",
      skip: (x) => x.goal === "maintain",
      body: (
        <div className="grid grid-cols-1 gap-4">
          <NumberField
            value={a.targetWeightKg ?? a.weightKg}
            onChange={(n) => set("targetWeightKg", n)}
            unit="kg"
            min={35}
            max={300}
            step={0.5}
          />
          <button
            type="button"
            className="auth-link justify-self-center"
            onClick={() => {
              set("targetWeightKg", null);
              next();
            }}
          >
            {t("I don’t have one")}
          </button>
        </div>
      ),
    },
    {
      id: "rate",
      section: "Your goal",
      title: a.goal === "gain" ? "How fast do you want to gain?" : "How fast do you want to lose?",
      skip: (x) => x.goal === "maintain",
      body: (
        <div className="survey-options">
          {rates.map((r) => (
            <Option
              key={r.rate}
              selected={a.rate === r.rate}
              onClick={() => set("rate", r.rate)}
              title={r.title}
              detail={r.detail}
            />
          ))}
        </div>
      ),
    },
    {
      id: "activity",
      section: "Your lifestyle",
      title: "How active is a normal day?",
      subtitle: "Count your job and daily steps, not only workouts.",
      body: (
        <div className="survey-options">
          {activityLevels.map((l) => (
            <Option
              key={l.id}
              selected={a.activity === l.id}
              onClick={() => set("activity", l.id)}
              title={l.label}
              detail={l.detail}
            />
          ))}
        </div>
      ),
    },
    {
      id: "training",
      section: "Your lifestyle",
      title: "How many days a week do you exercise?",
      body: (
        <div className="survey-chips">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((n) => (
            <button
              type="button"
              key={n}
              className={a.trainingDays === n ? "selected" : ""}
              onClick={() => set("trainingDays", n)}
            >
              {n}
            </button>
          ))}
        </div>
      ),
    },
    {
      id: "diet",
      section: "Food preferences",
      title: "Which way of eating fits you best?",
      body: (
        <div className="survey-options">
          {diets.map((d) => (
            <Option
              key={d.id}
              selected={a.diet === d.id}
              onClick={() => set("diet", d.id)}
              title={d.id}
              detail={d.detail}
            />
          ))}
        </div>
      ),
    },
    {
      id: "allergies",
      section: "Allergies",
      title: "Do you have food allergies or intolerances?",
      subtitle: "These become strict exclusions across the whole app.",
      body: (
        <div className="grid grid-cols-1 gap-5">
          <div className="survey-chips wrap">
            <button
              type="button"
              className={a.allergies.length === 0 ? "selected" : ""}
              onClick={() => set("allergies", [])}
            >
              {t("None")}
            </button>
            {commonAllergens.map((n) => (
              <button
                type="button"
                key={n}
                className={a.allergies.includes(n) ? "selected" : ""}
                onClick={() => toggleAllergy(n)}
              >
                {t(n)}
              </button>
            ))}
            {a.allergies
              .filter((x) => !commonAllergens.includes(x))
              .map((n) => (
                <button type="button" key={n} className="selected" onClick={() => toggleAllergy(n)}>
                  {n} <X size={14} />
                </button>
              ))}
          </div>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const v = other.trim().toLowerCase();
              if (v && !a.allergies.includes(v)) set("allergies", [...a.allergies, v]);
              setOther("");
            }}
          >
            <input
              className="survey-input flex-1"
              placeholder={t("Another one, e.g. strawberries")}
              value={other}
              onChange={(e) => setOther(e.target.value)}
            />
            <Button type="submit" variant="outline" className="h-auto px-5">
              {t("Add")}
            </Button>
          </form>
        </div>
      ),
    },
    {
      id: "dislikes",
      section: "Food preferences",
      title: "Any foods you just don’t like?",
      subtitle: "Optional. We will avoid them in suggestions.",
      body: (
        <textarea
          className="survey-input min-h-28"
          placeholder={t("e.g. mushrooms, liver, coriander")}
          value={a.dislikes}
          onChange={(e) => set("dislikes", e.target.value)}
          maxLength={300}
        />
      ),
    },
    {
      id: "meals",
      section: "Your routine",
      title: "How many meals do you eat a day?",
      subtitle: "Snacks count as a meal.",
      body: (
        <div className="survey-chips">
          {[2, 3, 4, 5, 6].map((n) => (
            <button
              type="button"
              key={n}
              className={a.mealsPerDay === n ? "selected" : ""}
              onClick={() => set("mealsPerDay", n)}
            >
              {n}
            </button>
          ))}
        </div>
      ),
    },
    {
      id: "cooking",
      section: "Your routine",
      title: "How much time can you cook each day?",
      body: (
        <div className="survey-options">
          {[
            [10, "Under 15 minutes", "Assemble, microwave, no-cook"],
            [20, "About 20 minutes", "Quick one-pan meals"],
            [40, "About 40 minutes", "Regular home cooking"],
            [60, "An hour or more", "I enjoy cooking"],
          ].map(([m, label, d]) => (
            <Option
              key={m}
              selected={a.cookingMinutes === m}
              onClick={() => set("cookingMinutes", m as number)}
              title={label as string}
              detail={d as string}
            />
          ))}
        </div>
      ),
    },
    {
      id: "skill",
      section: "Your routine",
      title: "How confident are you in the kitchen?",
      body: (
        <div className="survey-options">
          <Option
            selected={a.cookingSkill === "beginner"}
            onClick={() => set("cookingSkill", "beginner")}
            title={t("Beginner")}
            detail="Simple recipes, few steps"
          />
          <Option
            selected={a.cookingSkill === "intermediate"}
            onClick={() => set("cookingSkill", "intermediate")}
            title={t("Comfortable")}
            detail="I can follow most recipes"
          />
          <Option
            selected={a.cookingSkill === "advanced"}
            onClick={() => set("cookingSkill", "advanced")}
            title={t("Confident")}
            detail="I improvise and batch cook"
          />
        </div>
      ),
    },
    {
      id: "budget",
      section: "Your budget",
      title: "How much do you spend on food each week?",
      subtitle: "Groceries plus eating out, for your whole household.",
      valid: (x) => x.weeklyBudget > 0,
      body: (
        <div className="grid grid-cols-1 gap-4">
          <div className="survey-chips wrap">
            {currencies.map((c) => (
              <button
                type="button"
                key={c}
                className={a.currency === c ? "selected" : ""}
                onClick={() => {
                  set("currency", c);
                  set("weeklyBudget", c === "COP" ? 250000 : c === "MXN" ? 1500 : 100);
                }}
              >
                {c}
              </button>
            ))}
          </div>
          <label className="survey-money">
            <span>{a.currency}</span>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              value={a.weeklyBudget || ""}
              onChange={(e) => set("weeklyBudget", Number(e.target.value))}
            />
          </label>
        </div>
      ),
    },
    {
      id: "household",
      section: "Your budget",
      title: "How many people does that budget feed?",
      body: (
        <NumberField
          value={a.householdSize}
          onChange={(n) => set("householdSize", Math.max(1, Math.round(n)))}
          unit={a.householdSize === 1 ? "person" : "people"}
          min={1}
          max={12}
        />
      ),
    },
    {
      id: "budgetLevel",
      section: "Your budget",
      title: "How does that budget feel?",
      subtitle: "We pick foods that give you the most nutrition for your money.",
      body: (
        <div className="survey-options">
          <Option
            selected={a.budgetLevel === "tight"}
            onClick={() => set("budgetLevel", "tight")}
            title={t("Tight")}
            detail="Every coin counts"
            icon={<PiggyBank size={20} />}
          />
          <Option
            selected={a.budgetLevel === "moderate"}
            onClick={() => set("budgetLevel", "moderate")}
            title={t("Moderate")}
            detail="Careful, with some treats"
          />
          <Option
            selected={a.budgetLevel === "flexible"}
            onClick={() => set("budgetLevel", "flexible")}
            title={t("Flexible")}
            detail="Quality matters more than price"
          />
        </div>
      ),
    },
    {
      id: "shopping",
      section: "Your budget",
      title: "How often do you go grocery shopping?",
      body: (
        <div className="survey-options">
          {[
            [1, "Once a week"],
            [2, "Twice a week"],
            [4, "Several times a week"],
          ].map(([n, label]) => (
            <Option
              key={n}
              selected={a.shoppingPerWeek === n}
              onClick={() => set("shoppingPerWeek", n as number)}
              title={label as string}
            />
          ))}
        </div>
      ),
    },
  ];
  const visible = steps.filter((s) => !s.skip?.(a));
  const step = visible[Math.min(index, visible.length - 1)] as Step;
  const canNext = step.valid ? step.valid(a) : true;
  const plan = useMemo(() => buildPlan(a), [a]);

  function next() {
    if (index >= visible.length - 1) setDone(true);
    else setIndex(index + 1);
    window.scrollTo({ top: 0 });
  }
  function back() {
    if (done) setDone(false);
    else if (index > 0) setIndex(index - 1);
    else void navigate({ to: user ? "/" : "/login" });
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key === "Enter" &&
        !done &&
        canNext &&
        (e.target as HTMLElement)?.tagName !== "TEXTAREA" &&
        !(e.target as HTMLElement)?.closest("form")
      )
        next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  async function save() {
    const stored: StoredPlan = {
      version: 1,
      createdAt: new Date().toISOString(),
      answers: { ...a, name: a.name.trim() },
      plan,
    };
    if (!user) {
      writePendingPlan(stored);
      void navigate({ to: "/login" });
      return;
    }
    setSaving(true);
    const error = await savePlan(user, stored);
    setSaving(false);
    if (error) {
      toast.error(t("We could not save your plan. Please try again."));
      return;
    }
    await refresh();
    toast.success(t("Your nutrition plan is saved"));
    void navigate({ to: "/" });
  }

  const progress = done ? 100 : Math.round((index / visible.length) * 100);
  const kcalP = Math.round(((plan.protein * 4) / plan.calories) * 100),
    kcalF = Math.round(((plan.fat * 9) / plan.calories) * 100),
    kcalC = Math.max(0, 100 - kcalP - kcalF);

  return (
    <div className="survey-page">
      <header className="survey-header">
        <button type="button" className="survey-back" aria-label={t("Back")} onClick={back}>
          <ArrowLeft size={20} />
        </button>
        <div
          className="survey-progress"
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <span style={{ width: `${progress}%` }} />
        </div>
        <Link to="/" className="survey-close" aria-label={t("Close")}>
          <X size={20} />
        </Link>
      </header>

      {!done ? (
        <main className="survey-main" key={step.id}>
          <p className="eyebrow">
            {t(step.section)} · {t("{n} of {total}", { n: index + 1, total: visible.length })}
          </p>
          <h1 className="survey-title">{t(step.title)}</h1>
          {step.subtitle && <p className="subtle mt-2 text-[15px]">{t(step.subtitle)}</p>}
          <div className="mt-7">{step.body}</div>
          <div className="survey-footer">
            <Button className="w-full h-13 text-[15px] gap-2" disabled={!canNext} onClick={next}>
              {index === visible.length - 1 ? t("See my plan") : t("Continue")}
              <ArrowRight size={18} />
            </Button>
          </div>
        </main>
      ) : (
        <main className="survey-main survey-result">
          <p className="eyebrow flex items-center gap-2">
            <Sparkles size={14} />
            {t("Your plan")}
            {a.name ? `, ${a.name.trim()}` : ""}
          </p>
          <h1 className="survey-title">{t("Here is your starting point.")}</h1>
          <p className="subtle mt-2 text-[15px]">
            {t(
              "Built from your body, activity, goal, allergies and budget. These are estimates: we will adjust as you log your weight.",
            )}
          </p>

          {plan.warnings.map((w) => (
            <p key={w} className="notice mt-5 flex gap-3">
              <ShieldAlert size={18} className="shrink-0 mt-0.5" />
              {w}
            </p>
          ))}

          <section className="plan-hero">
            <span className="subtle">{t("Daily target")}</span>
            <div className="plan-kcal">
              {plan.calories.toLocaleString()}
              <small>{t("kcal")}</small>
            </div>
            <span className="subtle">
              {t("Maintenance ≈")} {plan.tdee.toLocaleString()} {t("kcal ·")} {plan.perMealCalories}{" "}
              {t("kcal per meal")}
            </span>
            <div className="plan-bar" aria-hidden="true">
              <span className="p" style={{ width: `${kcalP}%` }} />
              <span className="c" style={{ width: `${kcalC}%` }} />
              <span className="f" style={{ width: `${kcalF}%` }} />
            </div>
            <div className="plan-macros">
              <div>
                <span className="dot p" />
                {t("Protein")}
                <strong>{plan.protein} g</strong>
                <small>{kcalP}%</small>
              </div>
              <div>
                <span className="dot c" />
                {t("Carbs")}
                <strong>{plan.carbs} g</strong>
                <small>{kcalC}%</small>
              </div>
              <div>
                <span className="dot f" />
                {t("Fat")}
                <strong>{plan.fat} g</strong>
                <small>{kcalF}%</small>
              </div>
            </div>
          </section>

          <div className="plan-grid">
            <div className="stat-card">
              <Droplets className="text-water" size={20} />
              <p className="subtle mt-2">{t("Water")}</p>
              <p className="stat-value">{(plan.waterMl / 1000).toFixed(1)} L</p>
            </div>
            <div className="stat-card">
              <Wheat className="text-primary" size={20} />
              <p className="subtle mt-2">{t("Fiber")}</p>
              <p className="stat-value">{plan.fiber} g</p>
            </div>
            <div className="stat-card">
              <PiggyBank className="text-primary" size={20} />
              <p className="subtle mt-2">{t("Per person a day")}</p>
              <p className="stat-value">{money(plan.dailyBudget)}</p>
            </div>
            <div className="stat-card">
              <Target className="text-primary" size={20} />
              <p className="subtle mt-2">
                {plan.weeksToTarget ? t("Time to target") : t("Per meal")}
              </p>
              <p className="stat-value">
                {plan.weeksToTarget
                  ? t("~{n} wk", { n: plan.weeksToTarget })
                  : money(plan.perMealBudget)}
              </p>
            </div>
          </div>

          <section className="mt-8">
            <h2 className="section-title">{t("Proteins that fit your budget")}</h2>
            <p className="subtle mt-1">
              {t("Filtered by your diet and allergies, cheapest first.")}
            </p>
            <div className="survey-chips wrap mt-4 static">
              {plan.proteinSources.map((f) => (
                <span key={f}>{t(f)}</span>
              ))}
            </div>
            <h2 className="section-title mt-7">{t("Carbs to build meals on")}</h2>
            <div className="survey-chips wrap mt-4 static">
              {plan.carbSources.map((f) => (
                <span key={f}>{t(f)}</span>
              ))}
            </div>
          </section>

          <section className="mt-8">
            <h2 className="section-title">{t("Tips for you")}</h2>
            <ul className="plan-tips">
              {plan.tips.map((tip) => (
                <li key={tip}>
                  <Check size={16} className="text-primary shrink-0 mt-1" />
                  {tip}
                </li>
              ))}
            </ul>
          </section>

          <p className="subtle mt-8 text-xs">
            {t(
              "MealFlow does not give medical advice. If you have a medical condition, an eating disorder history, or are pregnant, check your plan with a professional.",
            )}
          </p>

          <div className="survey-footer">
            <Button
              className="w-full h-13 text-[15px] gap-2"
              disabled={saving}
              onClick={() => void save()}
            >
              {saving
                ? t("Saving…")
                : user
                  ? t("Save my plan")
                  : t("Create account to save my plan")}
              <ArrowRight size={18} />
            </Button>
            <Button
              variant="ghost"
              className="w-full mt-2"
              onClick={() => {
                setDone(false);
                setIndex(0);
              }}
            >
              {t("Change my answers")}
            </Button>
          </div>
        </main>
      )}
    </div>
  );
}
