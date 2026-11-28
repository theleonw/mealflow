import { describe, expect, it } from "vitest";
import { bmr, buildPlan, type SurveyAnswers } from "@/lib/nutrition-plan";

const base: SurveyAnswers = {
  name: "Ana",
  goal: "lose",
  rate: 0.5,
  sex: "female",
  age: 30,
  heightCm: 165,
  weightKg: 70,
  targetWeightKg: 64,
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
  weeklyBudget: 210000,
  householdSize: 1,
  budgetLevel: "moderate",
  shoppingPerWeek: 1,
};

describe("nutrition plan", () => {
  it("uses Mifflin-St Jeor for BMR", () => {
    expect(Math.round(bmr(base))).toBe(1420); // 700 + 1031.25 - 150 - 161
    expect(Math.round(bmr({ ...base, sex: "male" }))).toBe(1586);
  });

  it("sets a deficit for fat loss and macros that add up to the calories", () => {
    const p = buildPlan(base);
    expect(p.calories).toBeLessThan(p.tdee);
    expect(p.tdee - p.calories).toBeGreaterThan(450);
    const kcal = p.protein * 4 + p.carbs * 4 + p.fat * 9;
    expect(Math.abs(kcal - p.calories)).toBeLessThan(15);
    expect(p.weeksToTarget).toBe(12);
    expect(p.dailyBudget).toBe(30000);
  });

  it("never plans below the safety floor", () => {
    const p = buildPlan({
      ...base,
      weightKg: 45,
      heightCm: 150,
      age: 60,
      activity: "sedentary",
      rate: 0.75,
    });
    expect(p.calories).toBeGreaterThanOrEqual(1200);
  });

  it("keeps minors and pregnancy at maintenance", () => {
    expect(buildPlan({ ...base, age: 16 }).calories).toBe(
      Math.round(buildPlan({ ...base, age: 16, goal: "maintain" }).calories),
    );
    const pregnant = buildPlan({ ...base, pregnant: true });
    expect(pregnant.warnings.join(" ")).toMatch(/pregnan/i);
    expect(pregnant.calories).toBe(pregnant.tdee);
  });

  it("filters foods by allergies, diet and budget", () => {
    const p = buildPlan({
      ...base,
      allergies: ["Eggs", "fish", "gluten"],
      diet: "Vegetarian",
      budgetLevel: "tight",
    });
    const all = [...p.proteinSources, ...p.carbSources].join(" ");
    expect(all).not.toMatch(/Eggs|tuna|sardines|Salmon|Chicken|beef|Seitan|Oats|pasta|bread/i);
    expect(p.proteinSources[0]).toBe("Lentils");
  });
});
