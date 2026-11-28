import { describe, expect, it } from "vitest";
import { defaultMeal, parseMeal, sumLogs, tagMeal, weekSummary } from "@/lib/macro-tracker";

const row = (log_date: string, calories: number, protein = 0, servings = 1) => ({
  log_date,
  calories,
  protein,
  carbs: 0,
  fat: 0,
  servings,
});

describe("macro tracker", () => {
  it("tags and parses the meal without double-tagging", () => {
    const t = tagMeal("Lunch", "Chicken bowl");
    expect(t).toBe("Lunch · Chicken bowl");
    expect(tagMeal("Dinner", t)).toBe(t);
    expect(parseMeal(t)).toEqual({ meal: "Lunch", label: "Chicken bowl" });
    expect(parseMeal("Old entry")).toEqual({ meal: null, label: "Old entry" });
  });
  it("picks a meal from the time of day", () => {
    expect(defaultMeal(8)).toBe("Breakfast");
    expect(defaultMeal(13)).toBe("Lunch");
    expect(defaultMeal(17)).toBe("Snack");
    expect(defaultMeal(20)).toBe("Dinner");
  });
  it("sums servings", () => {
    expect(sumLogs([row("x", 200, 10, 1.5), row("x", 100, 5)])).toEqual({
      kcal: 400,
      protein: 20,
      carbs: 0,
      fat: 0,
    });
  });
  it("summarises a week with streak and on-target days", () => {
    const rows = [
      row("2026-11-24", 2000, 150),
      row("2026-11-25", 1500, 100),
      row("2026-11-26", 2100, 140),
      row("2026-11-27", 1950, 160),
    ];
    const w = weekSummary(rows, "2026-11-28", 2000);
    expect(w.days).toHaveLength(7);
    expect(w.days[6]!.date).toBe("2026-11-28");
    expect(w.daysLogged).toBe(4);
    expect(w.onTarget).toBe(3);
    expect(w.streak).toBe(4); // today is empty and does not break it
    expect(w.avg.kcal).toBe(1888);
    expect(w.avg.protein).toBe(138);
  });
});
