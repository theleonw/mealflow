import type { User } from "@supabase/supabase-js";

// Premium status is read from app_metadata, which only the server (service role) can write.
// The payment provider's webhook will set `premium_until` (ISO date) when a subscription is paid.
export function isPremium(user: User | null | undefined, now = new Date()) {
  const until = (user?.app_metadata as { premium_until?: string } | undefined)?.premium_until;
  return !!until && new Date(until).getTime() > now.getTime();
}

// Prices are placeholders until the owner confirms them and the payment provider is connected.
export const premiumPlans = [
  {
    id: "monthly",
    name: "Monthly",
    price: 14900,
    currency: "COP",
    period: "month",
    note: "Cancel anytime",
  },
  {
    id: "yearly",
    name: "Yearly",
    price: 119900,
    currency: "COP",
    period: "year",
    note: "Save 33% vs monthly",
  },
] as const;

export const FREE_AI_DAILY = 5;

export const premiumFeatures: { title: string; free: boolean | string }[] = [
  { title: "Nutrition plan from the survey", free: true },
  { title: "Pantry, grocery list and budget tracking", free: true },
  { title: "Barcode scanner and 30+ recipes", free: true },
  { title: "AI Chef", free: `${FREE_AI_DAILY}/day` },
  { title: "Automatic weekly meal plan for your macros and budget", free: false },
  { title: "Weekly check-ins that adapt your calories", free: false },
  { title: "Family mode: shared budget and everyone's allergies", free: false },
];

// Set to true once the payment provider is connected.
export const PAYMENTS_ENABLED = false;

/** While payments are not connected, every signed-in user gets Premium features (early access). */
export function hasPremiumAccess(user: User | null | undefined, now = new Date()) {
  return !!user && (!PAYMENTS_ENABLED || isPremium(user, now));
}
