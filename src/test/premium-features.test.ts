import { describe, expect, it } from "vitest";
import { recipes, hasAllergen, fitsDiet } from "@/lib/recipes";
import { addDays, buildWeekPlan, dayTotals } from "@/lib/week-plan";
import { checkIn, trend } from "@/lib/check-in";
import { combinedAllergies } from "@/lib/household";

const base = {
  recipes,
  startDate: "2026-11-30",
  calories: 2200,
  protein: 150,
  mealsPerDay: 4,
  diet: "Balanced",
  allergies: [] as string[],
  budgetLevel: "moderate" as const,
  cookingMinutes: 30,
  seed: 7,
};

describe("recipe library", () => {
  it("has 30+ recipes with consistent macros", () => {
    expect(recipes.length).toBeGreaterThanOrEqual(30);
    for (const r of recipes) {
      expect(Math.abs(r.calories - (r.protein * 4 + r.carbs * 4 + r.fat * 9))).toBeLessThanOrEqual(
        5,
      );
      expect(r.meals.length).toBeGreaterThan(0);
    }
    expect(new Set(recipes.map((r) => r.id)).size).toBe(recipes.length);
  });
});

describe("weekly plan", () => {
  it("fills 7 days with the requested meals and lands near the calorie target", () => {
    const plan = buildWeekPlan(base);
    expect(plan).toHaveLength(28);
    for (let d = 0; d < 7; d++) {
      const date = addDays(base.startDate, d);
      const t = dayTotals(
        plan.filter((p) => p.date === date),
        recipes,
      );
      expect(t.calories).toBeGreaterThan(base.calories * 0.75);
      expect(t.calories).toBeLessThan(base.calories * 1.25);
    }
  });

  it("never includes anyone's allergens or off-diet recipes", () => {
    const allergies = combinedAllergies(
      ["peanuts"],
      [{ id: "1", name: "Sofi", allergies: ["Milk", "eggs"] }],
    );
    const plan = buildWeekPlan({ ...base, diet: "Vegetarian", allergies, budgetLevel: "tight" });
    expect(plan.length).toBeGreaterThan(0);
    for (const p of plan) {
      const r = recipes.find((x) => x.id === p.recipeKey)!;
      expect(hasAllergen(r, allergies)).toBe(false);
      expect(fitsDiet(r, "Vegetarian")).toBe(true);
    }
  });

  it("prefers budget staples when money is tight", () => {
    const plan = buildWeekPlan({ ...base, budgetLevel: "tight" });
    const costs = plan.map((p) => recipes.find((r) => r.id === p.recipeKey)!.cost);
    expect(costs.every((c) => c === 1)).toBe(true);
  });
});

describe("weekly check-in", () => {
  const weights = Array.from({ length: 15 }, (_, i) => ({
    date: addDays("2026-11-01", i),
    kg: 80 - i * 0.05,
  }));

  it("smooths the weight trend", () => {
    const t = trend([
      { date: "2026-11-01", kg: 80 },
      { date: "2026-11-02", kg: 82 },
    ]);
    expect(t[1]!.kg).toBe(80.5);
  });

  it("asks for more data with fewer than 7 days", () => {
    expect(checkIn(weights.slice(0, 4), [], -0.5, 2000, 1500).enoughData).toBe(false);
  });

  it("estimates expenditure from intake and trend, and moves calories at most 150 kcal", () => {
    const intake = weights.map((w) => ({ date: w.date, calories: 2300 }));
    const r = checkIn(weights, intake, -0.5, 2000, 1500);
    expect(r.enoughData).toBe(true);
    expect(r.method).toBe("intake");
    expect(r.expenditure).toBeGreaterThan(2300); // losing weight while eating 2300 → burns more than that
    expect(Math.abs(r.suggestedCalories! - 2000)).toBeLessThanOrEqual(150);
  });

  it("lowers calories when weight is not dropping as planned", () => {
    const flat = weights.map((w) => ({ ...w, kg: 80 }));
    expect(checkIn(flat, [], -0.5, 2000, 1500).suggestedCalories).toBeLessThan(2000);
  });
});
