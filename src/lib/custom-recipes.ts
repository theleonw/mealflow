import type { Tables } from "@/integrations/supabase/types";
import { art, recipes, withCalories, type Animal, type MealType, type Recipe } from "./recipes";

// User recipes are stored in `saved_recipes` (collection "My recipes", recipe_key "custom:<id>"),
// with the recipe itself as JSON in `notes`. No schema change needed.
export const MY_RECIPES = "My recipes";

export type CustomRecipeInput = {
  title: string;
  time: number;
  protein: number;
  carbs: number;
  fat: number;
  ingredients: string[];
  steps: string[];
  allergens: string[];
  meals: MealType[];
  animal: Animal;
  cost: 1 | 2 | 3;
  emoji: string;
};

export function toRow(userId: string, id: string, r: CustomRecipeInput) {
  return {
    user_id: userId,
    recipe_key: `custom:${id}`,
    collection: MY_RECIPES,
    notes: JSON.stringify(r),
  };
}

export function fromRow(
  row: Pick<Tables<"saved_recipes">, "recipe_key" | "collection" | "notes">,
): Recipe | null {
  if (row.collection !== MY_RECIPES || !row.recipe_key.startsWith("custom:")) return null;
  try {
    const r = JSON.parse(row.notes) as CustomRecipeInput;
    if (!r.title || !Array.isArray(r.ingredients)) return null;
    return withCalories({
      id: row.recipe_key,
      title: r.title,
      tag: "My recipe",
      time: Number(r.time) || 20,
      protein: Number(r.protein) || 0,
      carbs: Number(r.carbs) || 0,
      fat: Number(r.fat) || 0,
      ingredients: r.ingredients,
      steps: r.steps ?? [],
      allergens: r.allergens ?? [],
      meals: r.meals?.length ? r.meals : ["Lunch", "Dinner"],
      animal: r.animal ?? "meat",
      cost: r.cost ?? 2,
      custom: true,
      image: art(r.emoji || "🍽️", 140),
    });
  } catch {
    return null;
  }
}

export function allRecipes(
  saved: Pick<Tables<"saved_recipes">, "recipe_key" | "collection" | "notes">[],
): Recipe[] {
  return [...recipes, ...saved.map(fromRow).filter((r): r is Recipe => !!r)];
}
