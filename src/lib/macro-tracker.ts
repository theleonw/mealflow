import { addDays } from "./week-plan";

export const TRACKER_MEALS = ["Breakfast", "Lunch", "Dinner", "Snack"] as const;
export type TrackerMeal = (typeof TRACKER_MEALS)[number];

const SEP = " · ";
const mealPattern = new RegExp(`^(${TRACKER_MEALS.join("|")})${SEP}(.+)$`);

/** nutrition_logs has no meal column, so the meal is stored as a name prefix. */
export function tagMeal(meal: TrackerMeal, name: string) {
  return parseMeal(name).meal ? name : `${meal}${SEP}${name}`.slice(0, 200);
}

export function parseMeal(name: string): { meal: TrackerMeal | null; label: string } {
  const m = mealPattern.exec(name);
  return m ? { meal: m[1] as TrackerMeal, label: m[2]! } : { meal: null, label: name };
}

export function defaultMeal(hour = new Date().getHours()): TrackerMeal {
  if (hour < 11) return "Breakfast";
  if (hour < 16) return "Lunch";
  if (hour < 18) return "Snack";
  return "Dinner";
}

export type Totals = { kcal: number; protein: number; carbs: number; fat: number };
type LogRow = {
  log_date: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  servings: number;
};

export function sumLogs(rows: Omit<LogRow, "log_date">[]): Totals {
  return rows.reduce<Totals>(
    (t, n) => {
      const s = Number(n.servings) || 0;
      return {
        kcal: t.kcal + Number(n.calories) * s,
        protein: t.protein + Number(n.protein) * s,
        carbs: t.carbs + Number(n.carbs) * s,
        fat: t.fat + Number(n.fat) * s,
      };
    },
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  );
}

export type DaySummary = Totals & { date: string; logged: boolean };

/** The `days` days ending on `end`, oldest first, plus averages over logged days. */
export function weekSummary(rows: LogRow[], end: string, calorieTarget: number, days = 7) {
  const list: DaySummary[] = Array.from({ length: days }, (_, i) => {
    const date = addDays(end, i - days + 1);
    const dayRows = rows.filter((r) => r.log_date === date);
    return { date, logged: dayRows.length > 0, ...sumLogs(dayRows) };
  });
  const logged = list.filter((d) => d.logged);
  const avg = (k: keyof Totals) =>
    logged.length ? Math.round(logged.reduce((n, d) => n + d[k], 0) / logged.length) : 0;
  const onTarget = logged.filter(
    (d) => calorieTarget > 0 && Math.abs(d.kcal - calorieTarget) <= calorieTarget * 0.1,
  ).length;
  // Streak counts back from `end`; an empty `end` day (still in progress) does not break it.
  let streak = 0;
  for (let i = list.length - 1; i >= 0; i--) {
    if (list[i]!.logged) streak++;
    else if (i !== list.length - 1) break;
  }
  return {
    days: list,
    daysLogged: logged.length,
    onTarget,
    streak,
    avg: { kcal: avg("kcal"), protein: avg("protein"), carbs: avg("carbs"), fat: avg("fat") },
  };
}
