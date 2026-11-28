import { describe, expect, it } from "vitest";
import { library, libraryEs, sections } from "@/lib/library";
import { ingredients } from "@/lib/library/ingredients";
import { recipes } from "@/lib/recipes";
import { dailyPicks } from "@/lib/picks";
import { formatClock } from "@/lib/timer";

describe("recipe library", () => {
  it("has more than 400 recipes with unique ids", () => {
    expect(recipes.length).toBeGreaterThan(400);
    expect(new Set(recipes.map((r) => r.id)).size).toBe(recipes.length);
  });

  it("fills every section", () => {
    for (const s of sections)
      expect(recipes.filter((r) => r.section === s).length).toBeGreaterThanOrEqual(20);
  });

  it("computes macros from the grams of each ingredient", () => {
    const r = library.find((x) => x.id === "chicken-rice-bowl")!;
    // 150 g chicken + 70 g rice + 150 g broccoli + 5 g oil
    const p =
      (ingredients["chicken"]!.p * 150 +
        ingredients["rice"]!.p * 70 +
        ingredients["broccoli"]!.p * 150) /
      100;
    expect(r.protein).toBe(Math.round(p));
    expect(r.amounts).toEqual([150, 70, 150, 5, 2]);
    for (const x of library) {
      const kcal = x.protein * 4 + x.carbs * 4 + x.fat * 9;
      expect(kcal, x.id).toBeGreaterThan(40);
      expect(kcal, x.id).toBeLessThan(1300);
    }
  });

  it("derives allergens and diet from the ingredients", () => {
    const shake = library.find((x) => x.id === "banana-pb-shake")!;
    expect(shake.allergens).toEqual(expect.arrayContaining(["peanuts", "milk"]));
    expect(shake.animal).toBe("veg");
    const tofu = library.find((x) => x.id === "tofu-veg-stir-fry")!;
    expect(tofu.animal).toBe("vegan");
    expect(tofu.allergens).toEqual(expect.arrayContaining(["soy", "wheat", "gluten"]));
  });

  it("has Spanish for every title, step and ingredient", () => {
    for (const r of library) {
      expect(libraryEs[r.title], r.id).toBeTruthy();
      r.steps.forEach((s) => expect(libraryEs[s], `${r.id}: ${s}`).toBeTruthy());
      r.ingredients.forEach((i) => expect(libraryEs[i], i).toBeTruthy());
    }
  });
});

describe("home picks", () => {
  it("gives five safe, varied recipes that change by day", () => {
    const a = dailyPicks(recipes, ["milk"], "Vegetarian", "2026-11-28");
    expect(a).toHaveLength(5);
    for (const r of a) {
      expect(r.allergens).not.toContain("milk");
      expect(r.animal === "veg" || r.animal === "vegan").toBe(true);
    }
    expect(new Set(a.map((r) => r.section)).size).toBeGreaterThan(2);
    const b = dailyPicks(recipes, ["milk"], "Vegetarian", "2026-11-29");
    expect(b.map((r) => r.id)).not.toEqual(a.map((r) => r.id));
  });
});

describe("timer clock", () => {
  it("shows hours only when needed", () => {
    expect(formatClock(65)).toBe("01:05");
    expect(formatClock(3 * 3600 + 5)).toBe("3:00:05");
  });
});
