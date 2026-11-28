import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import {
  PENDING_PLAN_KEY,
  normalizeAllergies,
  readStoredPlan,
  type StoredPlan,
} from "./nutrition-plan";

// The full survey and plan live in the user's auth metadata (no schema change needed);
// the fields the rest of the app already uses are copied into `preferences`.
export async function savePlan(user: User, stored: StoredPlan) {
  const { answers, plan } = stored;
  const meta = await supabase.auth.updateUser({ data: { nutrition_plan: stored } });
  if (meta.error) return meta.error;
  const { error } = await supabase.from("preferences").upsert({
    user_id: user.id,
    display_name: answers.name,
    currency: answers.currency,
    weekly_budget: Math.max(1, answers.weeklyBudget),
    diet: answers.diet,
    allergies: normalizeAllergies(answers.allergies),
    calorie_goal: plan.calories,
    water_goal: plan.waterMl,
  });
  return error;
}

export function readPendingPlan(): StoredPlan | null {
  try {
    const raw = localStorage.getItem(PENDING_PLAN_KEY);
    return raw ? readStoredPlan({ nutrition_plan: JSON.parse(raw) }) : null;
  } catch {
    return null;
  }
}

export function writePendingPlan(stored: StoredPlan | null) {
  try {
    if (stored) localStorage.setItem(PENDING_PLAN_KEY, JSON.stringify(stored));
    else localStorage.removeItem(PENDING_PLAN_KEY);
  } catch {
    /* storage unavailable: the plan simply is not carried over */
  }
}
