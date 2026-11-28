import { describe, expect, it } from "vitest";
import { parseScan } from "@/lib/meal-scan.functions";
import { allRecipes, fromRow, toRow } from "@/lib/custom-recipes";
import { recipes } from "@/lib/recipes";

describe("photo scan parsing", () => {
  it("reads JSON wrapped in prose and validates it", () => {
    const s = parseScan(
      'Here you go: {"title":"Rice and chicken","items":[{"name":"Rice","grams":"150","calories":195,"protein":4,"carbs":42,"fat":0.5}],"confidence":"high","notes":"","allergenWarnings":[]} thanks',
    );
    expect(s?.items[0]?.grams).toBe(150);
    expect(s?.confidence).toBe("high");
  });
  it("rejects replies without valid JSON", () => {
    expect(parseScan("I cannot see food")).toBeNull();
    expect(parseScan('{"items":[{"name":"x","grams":-5}]}')).toBeNull();
  });
});

describe("custom recipes", () => {
  it("round-trips through saved_recipes rows and joins the library", () => {
    const row = toRow("u1", "abc", {
      title: "Mom's lentils",
      time: 30,
      protein: 20,
      carbs: 50,
      fat: 5,
      ingredients: ["Lentils", "Rice"],
      steps: ["Cook"],
      allergens: [],
      meals: ["Lunch"],
      animal: "vegan",
      cost: 1,
      emoji: "🍲",
    });
    const r = fromRow(row)!;
    expect(r.id).toBe("custom:abc");
    expect(r.calories).toBe(330);
    expect(r.custom).toBe(true);
    expect(
      allRecipes([row, { recipe_key: "bowl", collection: "Favorites", notes: "" }]),
    ).toHaveLength(recipes.length + 1);
  });
  it("has desserts and 60+ recipes", () => {
    expect(recipes.length).toBeGreaterThanOrEqual(60);
    expect(recipes.filter((r) => r.meals.includes("Dessert")).length).toBeGreaterThanOrEqual(10);
  });
});
