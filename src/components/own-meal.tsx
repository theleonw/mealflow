import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { toRow, type CustomRecipeInput } from "@/lib/custom-recipes";
import type { MealType } from "@/lib/recipes";
import { locale, t } from "@/lib/i18n";
import { useMealFlow } from "./mealflow-provider";

const slots: MealType[] = ["Breakfast", "Lunch", "Snack", "Dinner"];
const emojis = ["🍽️", "🥗", "🍳", "🥪", "🍝", "🍲", "🌮", "🫓", "🍗", "🐟", "🥣", "🍎"];

function dayKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** When only calories are known, split them like a balanced plate: 25% protein, 50% carbs, 25% fat. */
export function macrosFrom(kcal: number, p: number, c: number, f: number) {
  if (p || c || f) return { protein: p, carbs: c, fat: f };
  if (!kcal) return { protein: 0, carbs: 0, fat: 0 };
  return {
    protein: Math.round((kcal * 0.25) / 4),
    carbs: Math.round((kcal * 0.5) / 4),
    fat: Math.round((kcal * 0.25) / 9),
  };
}

/**
 * "Add my own meal": write whatever you plan to eat and put it on one or more days.
 * It is saved under My recipes so it can be reused, then added to the plan.
 */
export function OwnMealDialog({
  open,
  onOpenChange,
  day,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  day: string;
}) {
  const { requireUser, refresh } = useMealFlow();
  const [busy, setBusy] = useState(false);
  const [slot, setSlot] = useState<MealType>("Lunch");
  const [emoji, setEmoji] = useState("🍽️");
  const [days, setDays] = useState<string[]>([day]);
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return {
      key: dayKey(d),
      label: d.toLocaleDateString(locale(), { weekday: "short" }),
      n: d.getDate(),
    };
  });
  const toggleDay = (k: string) =>
    setDays((v) => (v.includes(k) ? v.filter((x) => x !== k) : [...v, k]));

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const u = requireUser();
    if (!u) return;
    const f = new FormData(e.currentTarget);
    const title = String(f.get("title") || "").trim();
    const num = (k: string) => Math.max(0, Number(f.get(k) || 0));
    const servings = Math.min(10, Math.max(0.5, Number(f.get("servings") || 1)));
    if (!title) return void toast.error(t("Write what you will eat."));
    if (!days.length) return void toast.error(t("Choose at least one day."));
    const macros = macrosFrom(num("kcal"), num("protein"), num("carbs"), num("fat"));
    const input: CustomRecipeInput = {
      title,
      time: 15,
      ...macros,
      ingredients: String(f.get("ingredients") || "")
        .split(/[,\n]/)
        .map((s) => s.trim())
        .filter(Boolean),
      steps: [],
      allergens: [],
      meals: [slot],
      animal: "meat",
      cost: 2,
      emoji,
    };
    setBusy(true);
    const id = crypto.randomUUID();
    const saved = await supabase.from("saved_recipes").insert(toRow(u.id, id, input));
    const planned = saved.error
      ? saved
      : await supabase.from("meal_entries").insert(
          days.map((d) => ({
            user_id: u.id,
            recipe_key: `custom:${id}`,
            meal_date: d,
            meal_type: slot === "Dessert" ? "Snack" : slot,
            servings,
          })),
        );
    setBusy(false);
    if (planned.error) return void toast.error(t("Could not save. Please try again."));
    await refresh();
    toast.success(t("Added to {n} day(s) of your plan", { n: days.length }));
    onOpenChange(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (o) setDays([day]);
        onOpenChange(o);
      }}
    >
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("Add my own meal")}</DialogTitle>
          <DialogDescription>
            {t("Write your own menu. It is saved in My recipes so you can reuse it.")}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="form-grid" key={String(open)}>
          <label>
            {t("What will you eat?")}
            <input
              className="field"
              name="title"
              required
              maxLength={80}
              placeholder={t("e.g. Rice, beans and grilled chicken")}
            />
          </label>
          <div className="filter-chips flex-wrap" role="radiogroup" aria-label={t("Icon")}>
            {emojis.map((x) => (
              <button
                key={x}
                type="button"
                className={emoji === x ? "selected" : ""}
                onClick={() => setEmoji(x)}
                aria-label={x}
              >
                {x}
              </button>
            ))}
          </div>
          <div>
            <span className="text-sm font-semibold">{t("Meal")}</span>
            <div className="meal-chips mt-2">
              {slots.map((s) => (
                <Button
                  key={s}
                  type="button"
                  variant={slot === s ? "default" : "outline"}
                  onClick={() => setSlot(s)}
                >
                  {t(s)}
                </Button>
              ))}
            </div>
          </div>
          <div>
            <span className="text-sm font-semibold">{t("Days")}</span>
            <div className="own-days mt-2">
              {week.map((d) => (
                <button
                  key={d.key}
                  type="button"
                  className={days.includes(d.key) ? "on" : ""}
                  onClick={() => toggleDay(d.key)}
                  aria-pressed={days.includes(d.key)}
                >
                  <small>{d.label}</small>
                  <strong>{d.n}</strong>
                </button>
              ))}
            </div>
          </div>
          <label>
            {t("Ingredients (optional, separated by commas)")}
            <textarea
              className="field min-h-20"
              name="ingredients"
              placeholder={t("rice, beans, chicken, avocado")}
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label>
              {t("Servings")}
              <input
                className="field"
                name="servings"
                type="number"
                min="0.5"
                max="10"
                step="0.5"
                defaultValue="1"
              />
            </label>
            <label>
              {t("Calories (kcal)")}
              <input
                className="field"
                name="kcal"
                type="number"
                min="0"
                inputMode="numeric"
                placeholder="550"
              />
            </label>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <label>
              {t("Protein g")}
              <input className="field" name="protein" type="number" min="0" inputMode="numeric" />
            </label>
            <label>
              {t("Carbs g")}
              <input className="field" name="carbs" type="number" min="0" inputMode="numeric" />
            </label>
            <label>
              {t("Fat g")}
              <input className="field" name="fat" type="number" min="0" inputMode="numeric" />
            </label>
          </div>
          <p className="subtle text-xs">
            {t("If you only know the calories, we estimate the macros. Everything is an estimate.")}
          </p>
          <Button disabled={busy} className="h-12">
            {busy ? t("Saving…") : t("Add to my plan")}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
