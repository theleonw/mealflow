import { supabase } from "@/integrations/supabase/client";

/** Removes planned meals. With `day`, only that day; otherwise the whole plan. */
export async function clearMealPlan(userId: string, day?: string) {
  let q = supabase.from("meal_entries").delete().eq("user_id", userId);
  if (day) q = q.eq("meal_date", day);
  return q;
}

/** Empties the shopping list. With `onlyChecked`, removes just what is already bought. */
export async function clearGroceries(userId: string, onlyChecked = false) {
  let q = supabase.from("grocery_items").delete().eq("user_id", userId);
  if (onlyChecked) q = q.eq("checked", true);
  return q;
}
