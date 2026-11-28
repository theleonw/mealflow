import { t } from "@/lib/i18n";
// Nutrition plan engine for the onboarding survey.
// Energy: Mifflin-St Jeor BMR x activity factor, then a goal adjustment based on the
// weekly rate (about 7700 kcal per kg of body weight). Every result is an estimate.

export type Sex = "female" | "male";
export type Goal = "lose" | "maintain" | "gain";
export type Activity = "sedentary" | "light" | "moderate" | "very" | "athlete";
export type BudgetLevel = "tight" | "moderate" | "flexible";
export type Diet =
  | "Balanced"
  | "Vegetarian"
  | "Vegan"
  | "Pescatarian"
  | "Mediterranean"
  | "High-protein"
  | "Low-sodium"
  | "Lactose-free"
  | "Gluten-free";

export type SurveyAnswers = {
  name: string;
  goal: Goal;
  /** kg per week, always positive; ignored when goal is maintain */
  rate: number;
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number | null;
  pregnant: boolean;
  activity: Activity;
  trainingDays: number;
  diet: Diet;
  allergies: string[];
  dislikes: string;
  mealsPerDay: number;
  cookingMinutes: number;
  cookingSkill: "beginner" | "intermediate" | "advanced";
  currency: string;
  weeklyBudget: number;
  householdSize: number;
  budgetLevel: BudgetLevel;
  shoppingPerWeek: number;
};

export type NutritionPlan = {
  bmr: number;
  tdee: number;
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
  fiber: number;
  waterMl: number;
  perMealCalories: number;
  dailyBudget: number;
  perMealBudget: number;
  weeksToTarget: number | null;
  proteinSources: string[];
  carbSources: string[];
  tips: string[];
  warnings: string[];
};

export const activityLevels: { id: Activity; label: string; detail: string; factor: number }[] = [
  {
    id: "sedentary",
    label: "Mostly sitting",
    detail: "Desk job, under 5,000 steps a day",
    factor: 1.2,
  },
  {
    id: "light",
    label: "Lightly active",
    detail: "5,000–8,000 steps or light exercise 1–3 days",
    factor: 1.375,
  },
  {
    id: "moderate",
    label: "Active",
    detail: "8,000–12,000 steps or training 3–5 days",
    factor: 1.55,
  },
  {
    id: "very",
    label: "Very active",
    detail: "On your feet all day or hard training 6–7 days",
    factor: 1.725,
  },
  {
    id: "athlete",
    label: "Athlete",
    detail: "Physical job plus training, or two sessions a day",
    factor: 1.9,
  },
];

export const commonAllergens = [
  "milk",
  "eggs",
  "fish",
  "shellfish",
  "peanuts",
  "tree nuts",
  "wheat",
  "gluten",
  "soy",
  "sesame",
];

type Food = {
  name: string;
  allergens: string[];
  animal: "meat" | "fish" | "dairy-egg" | null;
  cost: 1 | 2 | 3;
};

// cost: 1 = usually cheapest per gram of protein, 3 = usually most expensive.
const proteinFoods: Food[] = [
  { name: "Lentils", allergens: [], animal: null, cost: 1 },
  { name: "Black or red beans", allergens: [], animal: null, cost: 1 },
  { name: "Chickpeas", allergens: [], animal: null, cost: 1 },
  { name: "Eggs", allergens: ["eggs"], animal: "dairy-egg", cost: 1 },
  { name: "Chicken thighs", allergens: [], animal: "meat", cost: 1 },
  { name: "Canned sardines", allergens: ["fish"], animal: "fish", cost: 1 },
  { name: "Peanut butter", allergens: ["peanuts"], animal: null, cost: 1 },
  { name: "Milk or kefir", allergens: ["milk"], animal: "dairy-egg", cost: 1 },
  { name: "Tofu", allergens: ["soy"], animal: null, cost: 2 },
  { name: "Canned tuna", allergens: ["fish"], animal: "fish", cost: 2 },
  { name: "Chicken breast", allergens: [], animal: "meat", cost: 2 },
  { name: "Greek yogurt", allergens: ["milk"], animal: "dairy-egg", cost: 2 },
  { name: "Cottage cheese", allergens: ["milk"], animal: "dairy-egg", cost: 2 },
  { name: "Ground turkey", allergens: [], animal: "meat", cost: 2 },
  { name: "Tempeh", allergens: ["soy"], animal: null, cost: 2 },
  { name: "Seitan", allergens: ["wheat", "gluten"], animal: null, cost: 2 },
  { name: "Whey protein", allergens: ["milk"], animal: "dairy-egg", cost: 2 },
  { name: "Pea protein powder", allergens: [], animal: null, cost: 2 },
  { name: "Lean beef", allergens: [], animal: "meat", cost: 3 },
  { name: "Salmon", allergens: ["fish"], animal: "fish", cost: 3 },
  { name: "Shrimp", allergens: ["shellfish"], animal: "fish", cost: 3 },
];

const carbFoods: Food[] = [
  { name: "Rice", allergens: [], animal: null, cost: 1 },
  { name: "Oats", allergens: ["gluten"], animal: null, cost: 1 },
  { name: "Potatoes", allergens: [], animal: null, cost: 1 },
  { name: "Plantain", allergens: [], animal: null, cost: 1 },
  { name: "Corn arepas or tortillas", allergens: [], animal: null, cost: 1 },
  { name: "Bananas", allergens: [], animal: null, cost: 1 },
  { name: "Whole-wheat pasta", allergens: ["wheat", "gluten"], animal: null, cost: 1 },
  { name: "Whole-grain bread", allergens: ["wheat", "gluten"], animal: null, cost: 2 },
  { name: "Sweet potatoes", allergens: [], animal: null, cost: 2 },
  { name: "Quinoa", allergens: [], animal: null, cost: 3 },
];

const round = (n: number, step = 1) => Math.round(n / step) * step;

export function normalizeAllergies(list: string[]) {
  return [...new Set(list.map((a) => a.toLowerCase().trim()).filter(Boolean))];
}

function allowed(food: Food, diet: Diet, allergies: string[]) {
  const blocked = normalizeAllergies(allergies);
  if (food.allergens.some((a) => blocked.includes(a))) return false;
  if (blocked.includes("gluten") && food.allergens.includes("wheat")) return false;
  if (diet === "Vegan" && food.animal) return false;
  if (diet === "Vegetarian" && (food.animal === "meat" || food.animal === "fish")) return false;
  if (diet === "Pescatarian" && food.animal === "meat") return false;
  if (diet === "Lactose-free" && food.allergens.includes("milk")) return false;
  if (diet === "Gluten-free" && food.allergens.some((a) => a === "gluten" || a === "wheat"))
    return false;
  return true;
}

function pick(foods: Food[], a: SurveyAnswers, count: number) {
  const maxCost = a.budgetLevel === "tight" ? 1 : a.budgetLevel === "moderate" ? 2 : 3;
  const ok = foods.filter((f) => allowed(f, a.diet, a.allergies));
  const inBudget = ok.filter((f) => f.cost <= maxCost);
  const list = (inBudget.length >= Math.min(count, 3) ? inBudget : ok).sort(
    (x, y) => x.cost - y.cost,
  );
  return list.slice(0, count).map((f) => f.name);
}

export function bmr(a: Pick<SurveyAnswers, "sex" | "age" | "heightCm" | "weightKg">) {
  return 10 * a.weightKg + 6.25 * a.heightCm - 5 * a.age + (a.sex === "male" ? 5 : -161);
}

/** overrideCalories: used by weekly check-ins to replace the formula estimate with the measured one. */
export function buildPlan(a: SurveyAnswers, overrideCalories?: number): NutritionPlan {
  const warnings: string[] = [];
  const tips: string[] = [];
  const factor = activityLevels.find((l) => l.id === a.activity)?.factor ?? 1.375;
  const base = bmr(a);
  const tdee = base * factor;

  let goal: Goal = a.goal;
  if (a.age < 18 && goal !== "maintain") {
    warnings.push(
      "You are under 18, so the plan keeps you at maintenance. Talk to a doctor or dietitian before dieting.",
    );
    goal = "maintain";
  }
  if (a.pregnant && goal === "lose") {
    warnings.push(
      "Weight loss is not planned during pregnancy or breastfeeding. Your plan is set to maintenance; follow your doctor’s advice.",
    );
    goal = "maintain";
  }

  // Cap the weekly rate at 1% of body weight for loss and 0.5% for gain.
  const maxRate = goal === "lose" ? a.weightKg * 0.01 : a.weightKg * 0.005;
  const rate = goal === "maintain" ? 0 : Math.min(Math.abs(a.rate), maxRate);
  if (goal !== "maintain" && Math.abs(a.rate) > maxRate + 0.001) {
    warnings.push(
      `Your rate was limited to ${rate.toFixed(2)} kg per week to keep it sustainable.`,
    );
  }
  const dailyDelta = (rate * 7700) / 7;
  let calories = goal === "lose" ? tdee - dailyDelta : goal === "gain" ? tdee + dailyDelta : tdee;

  if (overrideCalories) calories = overrideCalories;
  const floor = a.sex === "male" ? 1500 : 1200;
  if (calories < floor) {
    calories = floor;
    warnings.push(
      `Calories were raised to ${floor} kcal, the minimum this app will plan without medical supervision.`,
    );
  }
  calories = round(calories, 10);

  // Protein per kg: higher while losing to protect muscle. Use a lean reference weight when BMI is high.
  const heightM = a.heightCm / 100;
  const bmi = a.weightKg / (heightM * heightM);
  const refWeight = bmi > 30 ? 25 * heightM * heightM : a.weightKg;
  const proteinPerKg = goal === "lose" ? 2.0 : goal === "gain" ? 1.8 : 1.6;
  let protein = round(refWeight * proteinPerKg * (a.diet === "High-protein" ? 1.1 : 1));
  const fat = round(
    Math.max((calories * (a.diet === "Mediterranean" ? 0.32 : 0.27)) / 9, a.weightKg * 0.6),
  );
  let carbs = round((calories - protein * 4 - fat * 9) / 4);
  if (carbs < 50) {
    carbs = 50;
    protein = round((calories - fat * 9 - carbs * 4) / 4);
  }
  const fiber = round((calories / 1000) * 14);
  const waterMl = round(a.weightKg * 35 + a.trainingDays * 70, 50);

  const people = Math.max(1, a.householdSize);
  const dailyBudget = a.weeklyBudget / 7 / people;
  const perMealBudget = dailyBudget / Math.max(1, a.mealsPerDay);

  let weeksToTarget: number | null = null;
  if (a.targetWeightKg && rate > 0) {
    const diff = goal === "lose" ? a.weightKg - a.targetWeightKg : a.targetWeightKg - a.weightKg;
    if (diff > 0) weeksToTarget = Math.ceil(diff / rate);
  }

  if (a.budgetLevel === "tight") {
    tips.push(
      t(
        "Build meals around beans, lentils, eggs, rice and seasonal vegetables: they give the most protein and fiber for your money.",
      ),
    );
    tips.push(t("Cook in batches 2 times a week and freeze portions to avoid waste."));
  } else if (a.budgetLevel === "moderate") {
    tips.push(t("Mix cheap staples with one premium protein a few times a week."));
  } else {
    tips.push(
      t(
        "Your budget allows variety: rotate fish, lean meats and fresh produce to cover micronutrients.",
      ),
    );
  }
  if (a.cookingMinutes <= 20)
    tips.push(
      t("Short on time: plan one-pan and sheet-tray meals, and keep pre-cooked grains ready."),
    );
  if (a.shoppingPerWeek <= 1)
    tips.push(
      t(
        "You shop once a week: put fragile produce first in your plan and frozen vegetables later in the week.",
      ),
    );
  if (protein / Math.max(1, a.mealsPerDay) > 50)
    tips.push(
      t("Aim for about {n} g of protein per meal so it is easier to reach your target.", {
        n: round(protein / a.mealsPerDay),
      }),
    );
  if (normalizeAllergies(a.allergies).length) {
    tips.push(
      t(
        "Your allergies ({list}) are strict exclusions everywhere in MealFlow. Always check product labels for traces.",
        {
          list: normalizeAllergies(a.allergies)
            .map((x) => t(x))
            .join(", "),
        },
      ),
    );
  }

  return {
    bmr: round(base),
    tdee: round(tdee, 10),
    calories,
    protein,
    fat,
    carbs,
    fiber,
    waterMl,
    perMealCalories: round(calories / Math.max(1, a.mealsPerDay), 10),
    dailyBudget,
    perMealBudget,
    weeksToTarget,
    proteinSources: pick(proteinFoods, a, 6),
    carbSources: pick(carbFoods, a, 5),
    tips,
    warnings,
  };
}

export type StoredPlan = {
  version: 1;
  createdAt: string;
  answers: SurveyAnswers;
  plan: NutritionPlan;
};

export const PENDING_PLAN_KEY = "mealflow.pendingPlan";

export function readStoredPlan(meta: unknown): StoredPlan | null {
  const value = (meta as { nutrition_plan?: StoredPlan } | null | undefined)?.nutrition_plan;
  return value && value.version === 1 && value.plan ? value : null;
}
