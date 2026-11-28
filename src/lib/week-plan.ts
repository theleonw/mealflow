import { dislikes, fitsDiet, hasAllergen, type MealType, type Recipe } from "./recipes";

export type WeekPlanInput = {
  recipes: Recipe[];
  startDate: string; // YYYY-MM-DD
  days?: number;
  calories: number;
  protein: number;
  mealsPerDay: number;
  diet: string;
  allergies: string[];
  dislikes?: string;
  budgetLevel: "tight" | "moderate" | "flexible";
  cookingMinutes: number;
  seed?: number;
};

export type PlannedMeal = { date: string; mealType: MealType; recipeKey: string; servings: number };

const slotsFor: Record<number, MealType[]> = {
  2: ["Breakfast", "Dinner"],
  3: ["Breakfast", "Lunch", "Dinner"],
  4: ["Breakfast", "Lunch", "Snack", "Dinner"],
  5: ["Breakfast", "Snack", "Lunch", "Snack", "Dinner"],
  6: ["Breakfast", "Snack", "Lunch", "Snack", "Dinner", "Snack"],
};
const share: Record<MealType, number> = {
  Breakfast: 0.25,
  Lunch: 0.35,
  Dinner: 0.3,
  Snack: 0.1,
  Dessert: 0.1,
};

export function addDays(date: string, n: number) {
  const d = new Date(date + "T12:00:00");
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// Small deterministic PRNG so the same inputs give the same week, and "shuffle" gives a new one.
function rng(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function eligibleRecipes(
  i: Pick<WeekPlanInput, "recipes" | "diet" | "allergies" | "dislikes">,
) {
  return i.recipes.filter(
    (r) => fitsDiet(r, i.diet) && !hasAllergen(r, i.allergies) && !dislikes(r, i.dislikes),
  );
}

export function buildWeekPlan(i: WeekPlanInput): PlannedMeal[] {
  const slots = slotsFor[Math.min(6, Math.max(2, i.mealsPerDay))] ?? slotsFor[3]!;
  const total = slots.reduce((n, s) => n + share[s], 0);
  const maxCost = i.budgetLevel === "tight" ? 1 : i.budgetLevel === "moderate" ? 2 : 3;
  const maxTime = Math.max(15, i.cookingMinutes * 1.5);
  const pool = eligibleRecipes(i);
  const rand = rng(i.seed ?? 1);
  const used = new Map<string, number>();
  const proteinPerKcal = i.protein / Math.max(1, i.calories);
  const out: PlannedMeal[] = [];

  for (let d = 0; d < (i.days ?? 7); d++) {
    const date = addDays(i.startDate, d);
    const today = new Set<string>();
    for (const slot of slots) {
      const target = (i.calories * share[slot]) / total;
      let candidates = pool.filter((r) => r.meals.includes(slot) && !today.has(r.id));
      const cheap = candidates.filter(
        (r) => r.cost <= maxCost && (r.time <= maxTime || slot === "Snack"),
      );
      if (cheap.length) candidates = cheap;
      if (!candidates.length) continue;
      const scored = candidates
        .map((r) => {
          const density = r.protein / r.calories; // favor protein-dense meals when the target is high
          const score =
            density * (proteinPerKcal > 0.075 ? 40 : 15) -
            (used.get(r.id) ?? 0) * 1.2 -
            (r.cost - 1) * 0.3 +
            rand() * 1.5;
          return { r, score };
        })
        .sort((x, y) => y.score - x.score);
      const pick = scored[0]!.r;
      const servings = Math.min(2.5, Math.max(0.5, Math.round((target / pick.calories) * 2) / 2));
      out.push({ date, mealType: slot, recipeKey: pick.id, servings });
      used.set(pick.id, (used.get(pick.id) ?? 0) + 1);
      today.add(pick.id);
    }
  }
  return out;
}

export function dayTotals(meals: { recipeKey: string; servings: number }[], recipes: Recipe[]) {
  return meals.reduce(
    (t, m) => {
      const r = recipes.find((x) => x.id === m.recipeKey);
      if (!r) return t;
      return {
        calories: t.calories + r.calories * m.servings,
        protein: t.protein + r.protein * m.servings,
        carbs: t.carbs + r.carbs * m.servings,
        fat: t.fat + r.fat * m.servings,
      };
    },
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );
}
