// Weekly check-in: estimate real energy expenditure from logged intake and the weight trend,
// then suggest new calories. Same idea as adaptive apps: the scale and the food log tell us
// what the formula could only guess.

export type WeightEntry = { date: string; kg: number };
export type IntakeDay = { date: string; calories: number };

const KCAL_PER_KG = 7700;
const MAX_STEP = 150; // never move targets more than this per check-in

const dayMs = 86_400_000;
const days = (a: string, b: string) =>
  Math.round((Date.parse(b + "T12:00:00") - Date.parse(a + "T12:00:00")) / dayMs);

/** Exponentially smoothed weight, so daily water swings don't drive decisions. */
export function trend(entries: WeightEntry[], alpha = 0.25) {
  const sorted = [...entries].sort((x, y) => x.date.localeCompare(y.date));
  const out: WeightEntry[] = [];
  let t: number | null = null;
  for (const e of sorted) {
    t = t === null ? e.kg : t + alpha * (e.kg - t);
    out.push({ date: e.date, kg: Math.round(t * 100) / 100 });
  }
  return out;
}

export type CheckIn = {
  enoughData: boolean;
  reason?: string;
  trendKg: number | null;
  weeklyChangeKg: number | null;
  expenditure: number | null;
  suggestedCalories: number | null;
  method: "intake" | "rate" | null;
};

/**
 * goalRateKg: signed kg per week (negative = lose). currentCalories: today's target.
 */
export function checkIn(
  weights: WeightEntry[],
  intake: IntakeDay[],
  goalRateKg: number,
  currentCalories: number,
  floor: number,
): CheckIn {
  const t = trend(weights);
  const last = t.at(-1);
  if (!last || t.length < 2) {
    return {
      enoughData: false,
      reason: "Log your weight at least 2 times this week.",
      trendKg: last?.kg ?? null,
      weeklyChangeKg: null,
      expenditure: null,
      suggestedCalories: null,
      method: null,
    };
  }
  // Use up to the last 21 days of data.
  const windowStart = t.find((e) => days(e.date, last.date) <= 21) ?? t[0]!;
  const span = days(windowStart.date, last.date);
  if (span < 7) {
    return {
      enoughData: false,
      reason: `Keep logging: we need 7 days of weigh-ins (you have ${span}).`,
      trendKg: last.kg,
      weeklyChangeKg: null,
      expenditure: null,
      suggestedCalories: null,
      method: null,
    };
  }
  const change = last.kg - windowStart.kg;
  const weekly = (change / span) * 7;

  const logged = intake.filter(
    (d) => d.date > windowStart.date && d.date <= last.date && d.calories > 0,
  );
  let expenditure: number | null = null;
  let target: number;
  let method: CheckIn["method"];
  if (logged.length >= span * 0.7) {
    const avgIntake = logged.reduce((n, d) => n + d.calories, 0) / logged.length;
    expenditure = avgIntake - (change * KCAL_PER_KG) / span;
    target = expenditure + (goalRateKg * KCAL_PER_KG) / 7;
    method = "intake";
  } else {
    // Not enough food logs: nudge by how far the actual rate is from the goal rate.
    target = currentCalories + ((goalRateKg - weekly) * KCAL_PER_KG) / 7 / 2;
    method = "rate";
  }
  const stepped = Math.min(
    currentCalories + MAX_STEP,
    Math.max(currentCalories - MAX_STEP, target),
  );
  const suggested = Math.max(floor, Math.round(stepped / 10) * 10);
  return {
    enoughData: true,
    trendKg: last.kg,
    weeklyChangeKg: Math.round(weekly * 100) / 100,
    expenditure: expenditure === null ? null : Math.round(expenditure / 10) * 10,
    suggestedCalories: suggested,
    method,
  };
}
