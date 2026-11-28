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

export const premiumFeatures: { title: string; free: boolean }[] = [
  { title: "Nutrition plan from the survey", free: true },
  { title: "Pantry, grocery list and budget tracking", free: true },
  { title: "Barcode scanner", free: true },
  { title: "Unlimited AI Chef", free: false },
  { title: "Weekly plan built from your macros and budget", free: false },
  { title: "Weekly calorie check-ins that adapt to your progress", free: false },
  { title: "Family mode: one budget, several profiles", free: false },
  { title: "No ads", free: false },
];

// Set to true once the payment provider is connected.
export const PAYMENTS_ENABLED = false;
