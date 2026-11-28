import { useMemo, useRef, useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  Camera,
  ChefHat,
  Copy,
  Loader2,
  Plus,
  Refrigerator,
  Search,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import {
  estimateRecipe,
  scanMealPhoto,
  type MealScan,
  type ScannedItem,
} from "@/lib/meal-scan.functions";
import { allRecipes, toRow, type CustomRecipeInput } from "@/lib/custom-recipes";
import type { Animal, MealType, Recipe } from "@/lib/recipes";
import { sectionOf } from "@/lib/recipes";
import { sections } from "@/lib/library";
import { commonAllergens } from "@/lib/nutrition-plan";
import { todayKey } from "@/lib/mealflow";
import {
  TRACKER_MEALS,
  defaultMeal,
  parseMeal,
  sumLogs,
  tagMeal,
  type TrackerMeal,
} from "@/lib/macro-tracker";
import { useMealFlow } from "./mealflow-provider";

import { t, getLang } from "@/lib/i18n";
export function useAllRecipes() {
  const { saved } = useMealFlow();
  return useMemo(() => allRecipes(saved), [saved]);
}

/** Downscale a photo in the browser so uploads stay small and fast on mobile data. */
async function resizeImage(file: File, max = 1024): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error("Could not read that image."));
      i.src = url;
    });
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.75);
  } finally {
    URL.revokeObjectURL(url);
  }
}

const round = (n: number) => Math.round(n);

function PhotoPicker({
  onPick,
  busy,
  label,
}: {
  onPick: (f: File) => void;
  busy: boolean;
  label: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={ref}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onPick(f);
          e.target.value = "";
        }}
      />
      <Button type="button" disabled={busy} className="gap-2" onClick={() => ref.current?.click()}>
        {busy ? <Loader2 className="animate-spin" size={18} /> : <Camera size={18} />}
        {busy ? t("Analyzing photo…") : label}
      </Button>
    </>
  );
}

/** Food log for one day: AI photo, recipes, manual entries and copy-from-yesterday. */
export function FoodLog({
  date: controlledDate,
  onDateChange,
  title,
}: { date?: string; onDateChange?: (d: string) => void; title?: string } = {}) {
  const { user, nutrition, refresh, requireUser } = useMealFlow();
  const recipes = useAllRecipes();
  const scanFn = useServerFn(scanMealPhoto);
  const [ownDate, setOwnDate] = useState(todayKey());
  const date = controlledDate ?? ownDate;
  const setDate = (d: string) => (onDateChange ? onDateChange(d) : setOwnDate(d));
  const [meal, setMeal] = useState<TrackerMeal>(() => defaultMeal());
  const [busy, setBusy] = useState(false);
  const [scan, setScan] = useState<MealScan | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [portion, setPortion] = useState(1);
  const [hint, setHint] = useState("");
  const [mode, setMode] = useState<"none" | "recipe" | "manual">("none");
  const [query, setQuery] = useState("");
  const day = nutrition.filter((n) => n.log_date === date);
  const totals = day.reduce(
    (t, n) => ({
      kcal: t.kcal + Number(n.calories) * Number(n.servings),
      p: t.p + Number(n.protein) * Number(n.servings),
      c: t.c + Number(n.carbs) * Number(n.servings),
      f: t.f + Number(n.fat) * Number(n.servings),
    }),
    { kcal: 0, p: 0, c: 0, f: 0 },
  );

  async function insert(
    rows: {
      name: string;
      calories: number;
      protein: number;
      carbs: number;
      fat: number;
      servings?: number;
    }[],
    msg: string,
  ) {
    const u = requireUser();
    if (!u) return false;
    const { error } = await supabase.from("nutrition_logs").insert(
      rows.map((r) => ({
        user_id: u.id,
        log_date: date,
        servings: 1,
        ...r,
        name: tagMeal(meal, r.name),
        calories: round(r.calories),
        protein: round(r.protein),
        carbs: round(r.carbs),
        fat: round(r.fat),
      })),
    );
    if (error) {
      toast.error(t("Could not save. Please try again."));
      return false;
    }
    await refresh();
    toast.success(msg);
    return true;
  }

  async function onPhoto(file: File) {
    if (!requireUser()) return;
    setBusy(true);
    setScan(null);
    try {
      const image = await resizeImage(file);
      setPreview(image);
      const r = await scanFn({
        data: { image, hint: hint || undefined, mode: "meal", lang: getLang() },
      });
      if (r.error || !r.scan) toast.error(r.error ? t(r.error) : t("Could not analyze the photo."));
      else if (!r.scan.items.length)
        toast.error(t("No food detected. Try a closer, top-down photo."));
      else {
        setScan(r.scan);
        setPortion(1);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("Could not analyze the photo."));
    } finally {
      setBusy(false);
    }
  }

  function editItem(i: number, patch: Partial<ScannedItem>) {
    if (!scan) return;
    const items = scan.items.map((it, j) => {
      if (j !== i) return it;
      // Changing grams rescales macros proportionally.
      if (patch.grams !== undefined && it.grams > 0) {
        const k = patch.grams / it.grams;
        return {
          ...it,
          grams: patch.grams,
          calories: it.calories * k,
          protein: it.protein * k,
          carbs: it.carbs * k,
          fat: it.fat * k,
        };
      }
      return { ...it, ...patch };
    });
    setScan({ ...scan, items });
  }

  async function logScan() {
    if (!scan) return;
    const ok = await insert(
      scan.items.map((it) => ({
        name: `${it.name} (${round(it.grams * portion)} g)`,
        calories: it.calories * portion,
        protein: it.protein * portion,
        carbs: it.carbs * portion,
        fat: it.fat * portion,
      })),
      t("{name} logged", { name: scan.title }),
    );
    if (ok) {
      setScan(null);
      setPreview(null);
      setHint("");
    }
  }

  async function manual(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const p = Number(f.get("p") || 0),
      c = Number(f.get("c") || 0),
      fat = Number(f.get("f") || 0);
    const kcal = Number(f.get("kcal") || 0) || p * 4 + c * 4 + fat * 9;
    const name = String(f.get("name") || "").trim();
    if (!name || kcal <= 0) {
      toast.error(t("Add a name and calories or macros."));
      return;
    }
    if (await insert([{ name, calories: kcal, protein: p, carbs: c, fat }], t("Food logged"))) {
      (e.target as HTMLFormElement).reset();
      setMode("none");
    }
  }

  async function copyYesterday() {
    const d = new Date(date + "T12:00:00");
    d.setDate(d.getDate() - 1);
    const y = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const rows = nutrition.filter((n) => n.log_date === y);
    if (!rows.length) {
      toast(t("Nothing was logged the day before."));
      return;
    }
    await insert(
      rows.map((n) => ({
        name: n.name,
        calories: Number(n.calories),
        protein: Number(n.protein),
        carbs: Number(n.carbs),
        fat: Number(n.fat),
        servings: Number(n.servings),
      })),
      t("Copied {n} items from yesterday", { n: rows.length }),
    );
  }

  const results = recipes
    .filter((r) => `${r.title} ${t(r.title)}`.toLowerCase().includes(query.toLowerCase()))
    .slice(0, 12);

  return (
    <section className="grid gap-4 mb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="section-title">{title ?? t("Food log")}</h2>
        {!onDateChange && (
          <input
            type="date"
            className="field max-w-44"
            value={date}
            max={todayKey()}
            onChange={(e) => setDate(e.target.value || todayKey())}
            aria-label={t("Log date")}
          />
        )}
      </div>
      {!onDateChange && (
        <div className="stat-card grid grid-cols-4 gap-2 text-center text-sm">
          <div>
            <span className="subtle block">{t("kcal")}</span>
            <strong>{round(totals.kcal)}</strong>
          </div>
          <div>
            <span className="subtle block">{t("Protein")}</span>
            <strong>{round(totals.p)} g</strong>
          </div>
          <div>
            <span className="subtle block">{t("Carbs")}</span>
            <strong>{round(totals.c)} g</strong>
          </div>
          <div>
            <span className="subtle block">{t("Fat")}</span>
            <strong>{round(totals.f)} g</strong>
          </div>
        </div>
      )}
      <div className="grid grid-cols-1 gap-2">
        <div className="meal-chips" role="radiogroup" aria-label={t("Add to meal")}>
          {TRACKER_MEALS.map((m) => (
            <Button
              key={m}
              size="sm"
              type="button"
              role="radio"
              aria-checked={meal === m}
              variant={meal === m ? "default" : "outline"}
              onClick={() => setMeal(m)}
            >
              {t(m)}
            </Button>
          ))}
        </div>
        <input
          className="field"
          placeholder={t("Optional: describe it (e.g. 'with 1 tbsp of oil')")}
          value={hint}
          onChange={(e) => setHint(e.target.value)}
          maxLength={200}
        />
        <div className="grid grid-cols-2 gap-2">
          <PhotoPicker onPick={(f) => void onPhoto(f)} busy={busy} label={t("Snap my meal")} />
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => setMode(mode === "recipe" ? "none" : "recipe")}
          >
            <ChefHat size={18} />
            {t("From recipes")}
          </Button>
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => setMode(mode === "manual" ? "none" : "manual")}
          >
            <Plus size={18} />
            {t("Quick add")}
          </Button>
          <Button variant="outline" className="gap-2" onClick={() => void copyYesterday()}>
            <Copy size={18} />
            {t("Copy yesterday")}
          </Button>
        </div>
      </div>

      {scan && (
        <div className="stat-card grid grid-cols-1 gap-3">
          <div className="flex items-start gap-3">
            {preview && (
              <img src={preview} alt="" className="size-16 rounded-lg object-cover shrink-0" />
            )}
            <div className="flex-1 min-w-0">
              <p className="font-semibold flex items-center gap-2">
                <Sparkles size={16} className="text-primary" />
                {scan.title}
              </p>
              <p className="subtle">
                {t("AI estimate · {level} confidence. Adjust grams if needed.", {
                  level: t(scan.confidence),
                })}
              </p>
            </div>
            <Button
              size="icon"
              variant="ghost"
              aria-label={t("Discard")}
              onClick={() => setScan(null)}
            >
              <X />
            </Button>
          </div>
          {scan.allergenWarnings.length > 0 && (
            <p className="notice">
              {t("May contain:")} {scan.allergenWarnings.join(", ")}
            </p>
          )}
          {scan.items.map((it, i) => (
            <div key={i} className="grid grid-cols-[1fr_84px] gap-2 items-center">
              <div className="min-w-0">
                <input
                  className="field"
                  value={it.name}
                  onChange={(e) => editItem(i, { name: e.target.value })}
                  aria-label={t("Food name")}
                />
                <p className="subtle text-xs mt-1">
                  {round(it.calories * portion)} {t("kcal · P")} {round(it.protein * portion)} · C{" "}
                  {round(it.carbs * portion)} · F {round(it.fat * portion)}
                </p>
              </div>
              <label className="text-xs subtle grid gap-1">
                {t("grams")}
                <input
                  className="field"
                  type="number"
                  min="1"
                  value={round(it.grams)}
                  onChange={(e) => editItem(i, { grams: Math.max(1, Number(e.target.value)) })}
                />
              </label>
            </div>
          ))}
          {scan.notes && <p className="subtle text-xs">{scan.notes}</p>}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="subtle text-sm">{t("I ate")}</span>
            {[0.5, 0.75, 1, 1.5, 2].map((k) => (
              <Button
                key={k}
                size="sm"
                variant={portion === k ? "default" : "outline"}
                onClick={() => setPortion(k)}
              >
                {k === 1 ? t("all") : `×${k}`}
              </Button>
            ))}
          </div>
          <Button onClick={() => void logScan()}>
            {t("Log")} {round(scan.items.reduce((n, it) => n + it.calories, 0) * portion)}{" "}
            {t("kcal")}
          </Button>
        </div>
      )}

      {mode === "recipe" && (
        <div className="stat-card grid grid-cols-1 gap-2">
          <div className="flex items-center gap-2">
            <Search size={18} className="text-muted-foreground" />
            <input
              autoFocus
              className="field"
              placeholder={t("Search 60+ recipes…")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          {results.map((r) => (
            <div key={r.id} className="list-row">
              <div className="flex items-center gap-3 min-w-0">
                <img src={r.image} alt="" className="size-10 rounded-md object-cover shrink-0" />
                <div className="min-w-0">
                  <strong className="text-sm block truncate">{t(r.title)}</strong>
                  <p className="subtle text-xs">
                    {r.calories} {t("kcal · P")} {r.protein} g
                  </p>
                </div>
              </div>
              <div className="flex gap-1 shrink-0">
                {[0.5, 1, 1.5].map((s) => (
                  <Button
                    key={s}
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      void insert(
                        [
                          {
                            name: t(r.title),
                            calories: r.calories,
                            protein: r.protein,
                            carbs: r.carbs,
                            fat: r.fat,
                            servings: s,
                          },
                        ],
                        t("{name} logged", { name: t(r.title) }),
                      )
                    }
                  >
                    {s}×
                  </Button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {mode === "manual" && (
        <form onSubmit={manual} className="stat-card grid grid-cols-1 gap-3">
          <input name="name" className="field" placeholder={t("What did you eat?")} required />
          <div className="grid grid-cols-4 gap-2">
            <label className="text-xs subtle grid gap-1">
              {t("kcal")}
              <input name="kcal" className="field" type="number" min="0" inputMode="numeric" />
            </label>
            <label className="text-xs subtle grid gap-1">
              {t("Protein g")}
              <input name="p" className="field" type="number" min="0" inputMode="numeric" />
            </label>
            <label className="text-xs subtle grid gap-1">
              {t("Carbs g")}
              <input name="c" className="field" type="number" min="0" inputMode="numeric" />
            </label>
            <label className="text-xs subtle grid gap-1">
              {t("Fat g")}
              <input name="f" className="field" type="number" min="0" inputMode="numeric" />
            </label>
          </div>
          <p className="subtle text-xs">{t("Leave kcal empty to calculate it from the macros.")}</p>
          <Button>{t("Log food")}</Button>
        </form>
      )}

      {day.length === 0 ? (
        <p className="subtle">
          {user ? t("Nothing logged for this day yet.") : t("Sign in to keep a food log.")}
        </p>
      ) : (
        [...TRACKER_MEALS, null].map((group) => {
          const rows = day.filter((n) => parseMeal(n.name).meal === group);
          if (!rows.length) return null;
          const sum = sumLogs(rows);
          return (
            <div key={group ?? "other"} className="grid gap-2">
              <div className="meal-group-head">
                <strong>{group ? t(group) : t("Other")}</strong>
                <span className="subtle text-xs">
                  {round(sum.kcal)} {t("kcal · P")} {round(sum.protein)} · C {round(sum.carbs)} · F{" "}
                  {round(sum.fat)}
                </span>
              </div>
              {rows.map((n) => (
                <div className="list-row" key={n.id}>
                  <div className="min-w-0">
                    <strong className="text-sm block truncate">{parseMeal(n.name).label}</strong>
                    <p className="subtle text-xs">
                      {round(Number(n.calories) * Number(n.servings))} {t("kcal · P")}{" "}
                      {round(Number(n.protein) * Number(n.servings))} · C{" "}
                      {round(Number(n.carbs) * Number(n.servings))} · F{" "}
                      {round(Number(n.fat) * Number(n.servings))}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <input
                      className="field"
                      style={{ width: 72 }}
                      aria-label={t("Servings for {name}", { name: n.name })}
                      type="number"
                      min="0.25"
                      step="0.25"
                      defaultValue={n.servings}
                      onBlur={async (e) => {
                        const servings = Number(e.target.value);
                        if (servings > 0 && servings !== Number(n.servings)) {
                          const { error } = await supabase
                            .from("nutrition_logs")
                            .update({ servings })
                            .eq("id", n.id);
                          if (error) toast.error(t("Could not update."));
                          else await refresh();
                        }
                      }}
                    />
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={t("Delete {name}", { name: n.name })}
                      onClick={async () => {
                        const { error } = await supabase
                          .from("nutrition_logs")
                          .delete()
                          .eq("id", n.id);
                        if (error) toast.error(t("Could not delete."));
                        else await refresh();
                      }}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          );
        })
      )}
    </section>
  );
}

/** Fridge photo → detected ingredients → add the ones you pick to the pantry. */
export function FridgeScanner() {
  const { requireUser, refresh } = useMealFlow();
  const scanFn = useServerFn(scanMealPhoto);
  const [busy, setBusy] = useState(false);
  const [items, setItems] = useState<{ name: string; grams: number; on: boolean }[]>([]);

  async function onPhoto(file: File) {
    if (!requireUser()) return;
    setBusy(true);
    try {
      const image = await resizeImage(file);
      const r = await scanFn({ data: { image, mode: "fridge", lang: getLang() } });
      if (r.error || !r.scan) toast.error(r.error ? t(r.error) : t("Could not analyze the photo."));
      else if (!r.scan.items.length)
        toast.error(t("No ingredients detected. Try better lighting."));
      else setItems(r.scan.items.map((i) => ({ name: i.name, grams: i.grams, on: true })));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("Could not analyze the photo."));
    } finally {
      setBusy(false);
    }
  }
  async function add() {
    const u = requireUser();
    if (!u) return;
    const pick = items.filter((i) => i.on && i.name.trim());
    const { error } = await supabase.from("pantry_items").insert(
      pick.map((i) => ({
        user_id: u.id,
        name: i.name.trim(),
        quantity: Math.max(1, Math.round(i.grams)),
        unit: "g",
        category: "Other",
      })),
    );
    if (error) toast.error(t("Could not add to your pantry."));
    else {
      await refresh();
      toast.success(t("{n} ingredients added to your pantry", { n: pick.length }));
      setItems([]);
    }
  }

  return (
    <div className="stat-card grid gap-4">
      <div className="flex items-center gap-3">
        <Refrigerator className="text-primary" />
        <div>
          <p className="font-semibold">{t("Snap your fridge")}</p>
          <p className="subtle">
            {t("AI lists what it sees. You choose what goes into your pantry.")}
          </p>
        </div>
      </div>
      <PhotoPicker onPick={(f) => void onPhoto(f)} busy={busy} label={t("Take a photo")} />
      {items.length > 0 && (
        <>
          <div className="grid gap-2">
            {items.map((it, i) => (
              <label key={i} className="flex items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={it.on}
                  onChange={(e) =>
                    setItems(items.map((x, j) => (j === i ? { ...x, on: e.target.checked } : x)))
                  }
                />
                <input
                  className="field flex-1"
                  value={it.name}
                  onChange={(e) =>
                    setItems(items.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))
                  }
                />
                <span className="subtle w-16 text-right">~{Math.round(it.grams)} g</span>
              </label>
            ))}
          </div>
          <Button onClick={() => void add()}>
            <Plus />
            {t("Add")} {items.filter((i) => i.on).length} {t("to pantry")}
          </Button>
        </>
      )}
    </div>
  );
}

/** Barcode result → log a portion in grams to today's food log. */
export function BarcodeLog({
  product,
}: {
  product: { name: string; calories: string; protein: string; carbs: string; fat: string };
}) {
  const { requireUser, refresh } = useMealFlow();
  const [grams, setGrams] = useState(100);
  const n = (v: string) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  const k = grams / 100;
  async function log() {
    const u = requireUser();
    if (!u) return;
    if (!Number.isFinite(Number(product.calories))) {
      toast.error(t("This product has no calorie data. Use Quick add instead."));
      return;
    }
    const { error } = await supabase.from("nutrition_logs").insert({
      user_id: u.id,
      name: tagMeal(defaultMeal(), `${product.name} (${grams} g)`),
      calories: Math.round(n(product.calories) * k),
      protein: Math.round(n(product.protein) * k),
      carbs: Math.round(n(product.carbs) * k),
      fat: Math.round(n(product.fat) * k),
      log_date: todayKey(),
    });
    if (error) toast.error(t("Could not log it."));
    else {
      await refresh();
      toast.success(t("Logged to today's food log"));
    }
  }
  return (
    <div className="flex items-end gap-2 mt-4">
      <label className="text-xs subtle grid gap-1">
        {t("Grams")}
        <input
          className="field w-24"
          type="number"
          min="1"
          value={grams}
          onChange={(e) => setGrams(Math.max(1, Number(e.target.value)))}
        />
      </label>
      <Button onClick={() => void log()}>
        <Plus />
        {t("Log")} {Math.round(n(product.calories) * k)} {t("kcal")}
      </Button>
    </div>
  );
}

const mealOptions: MealType[] = ["Breakfast", "Lunch", "Dinner", "Snack", "Dessert"];
const emojis = [
  "🍽️",
  "🥗",
  "🍲",
  "🍝",
  "🍗",
  "🐟",
  "🥩",
  "🌮",
  "🍳",
  "🥣",
  "🍰",
  "🍫",
  "🥤",
  "🍕",
  "🍔",
];

/** Create your own recipe; AI can estimate the macros from the ingredients. */
export function CreateRecipe({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const { requireUser, refresh } = useMealFlow();
  const estimateFn = useServerFn(estimateRecipe);
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({
    title: "",
    time: 20,
    servings: 2,
    ingredients: "",
    steps: "",
    protein: 0,
    carbs: 0,
    fat: 0,
    allergens: [] as string[],
    meals: ["Lunch", "Dinner"] as MealType[],
    animal: "meat" as Animal,
    cost: 2 as 1 | 2 | 3,
    emoji: "🍽️",
  });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((p) => ({ ...p, [k]: v }));
  const toggle = <T,>(list: T[], v: T) =>
    list.includes(v) ? list.filter((x) => x !== v) : [...list, v];

  async function estimate() {
    if (!requireUser()) return;
    if (f.title.trim().length < 2 || f.ingredients.trim().length < 3) {
      toast.error(t("Add a name and the ingredients first."));
      return;
    }
    setBusy(true);
    try {
      const r = await estimateFn({
        data: { title: f.title, ingredients: f.ingredients, servings: f.servings },
      });
      if (r.error || !r.estimate) toast.error(r.error ? t(r.error) : t("Could not estimate."));
      else {
        setF((p) => ({
          ...p,
          protein: Math.round(r.estimate.protein),
          carbs: Math.round(r.estimate.carbs),
          fat: Math.round(r.estimate.fat),
          allergens: [
            ...new Set([
              ...p.allergens,
              ...r.estimate.allergens.filter((a) => commonAllergens.includes(a)),
            ]),
          ],
        }));
        toast.success(t("Macros estimated. Check the allergens before saving."));
      }
    } finally {
      setBusy(false);
    }
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    const u = requireUser();
    if (!u) return;
    const ingredients = f.ingredients
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!f.title.trim() || !ingredients.length || !f.meals.length) {
      toast.error(t("Add a name, ingredients and at least one meal type."));
      return;
    }
    if (f.protein + f.carbs + f.fat <= 0) {
      toast.error(t("Add the macros per serving, or tap “Estimate with AI”."));
      return;
    }
    const input: CustomRecipeInput = {
      title: f.title.trim(),
      time: f.time,
      protein: f.protein,
      carbs: f.carbs,
      fat: f.fat,
      ingredients,
      steps: f.steps
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      allergens: f.allergens,
      meals: f.meals,
      animal: f.animal,
      cost: f.cost,
      emoji: f.emoji,
    };
    const { error } = await supabase
      .from("saved_recipes")
      .insert(toRow(u.id, crypto.randomUUID(), input));
    if (error) toast.error(t("Could not save your recipe."));
    else {
      await refresh();
      toast.success(t("Recipe saved. It can now appear in your weekly plan."));
      onOpenChange(false);
      setF((p) => ({
        ...p,
        title: "",
        ingredients: "",
        steps: "",
        protein: 0,
        carbs: 0,
        fat: 0,
        allergens: [],
      }));
    }
  }

  const kcal = f.protein * 4 + f.carbs * 4 + f.fat * 9;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("Create a recipe")}</DialogTitle>
        </DialogHeader>
        <form onSubmit={save} className="form-grid">
          <div className="flex flex-wrap gap-1">
            {emojis.map((e) => (
              <button
                type="button"
                key={e}
                className={`size-10 rounded-lg text-xl ${f.emoji === e ? "bg-secondary ring-2 ring-primary" : ""}`}
                onClick={() => set("emoji", e)}
              >
                {e}
              </button>
            ))}
          </div>
          <label>
            {t("Name")}
            <input
              className="field"
              value={f.title}
              onChange={(e) => set("title", e.target.value)}
              maxLength={80}
              required
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label>
              {t("Minutes")}
              <input
                className="field"
                type="number"
                min="1"
                value={f.time}
                onChange={(e) => set("time", Number(e.target.value))}
              />
            </label>
            <label>
              {t("Servings it makes")}
              <input
                className="field"
                type="number"
                min="1"
                max="20"
                value={f.servings}
                onChange={(e) => set("servings", Number(e.target.value))}
              />
            </label>
          </div>
          <label>
            {t("Ingredients, one per line, with amounts")}
            <textarea
              className="field min-h-28"
              value={f.ingredients}
              onChange={(e) => set("ingredients", e.target.value)}
              placeholder={t("200 g chicken breast\n1 cup rice\n1 tbsp olive oil")}
            />
          </label>
          <label>
            {t("Steps, one per line")}
            <textarea
              className="field min-h-24"
              value={f.steps}
              onChange={(e) => set("steps", e.target.value)}
            />
          </label>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold">
              {t("Per serving:")} {kcal} {t("kcal")}
            </span>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => void estimate()}
              className="gap-2"
            >
              {busy ? <Loader2 className="animate-spin" size={16} /> : <Wand2 size={16} />}
              {t("Estimate with AI")}
            </Button>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <label>
              {t("Protein g")}
              <input
                className="field"
                type="number"
                min="0"
                value={f.protein}
                onChange={(e) => set("protein", Number(e.target.value))}
              />
            </label>
            <label>
              {t("Carbs g")}
              <input
                className="field"
                type="number"
                min="0"
                value={f.carbs}
                onChange={(e) => set("carbs", Number(e.target.value))}
              />
            </label>
            <label>
              {t("Fat g")}
              <input
                className="field"
                type="number"
                min="0"
                value={f.fat}
                onChange={(e) => set("fat", Number(e.target.value))}
              />
            </label>
          </div>
          <fieldset className="grid gap-2">
            <legend className="text-sm font-semibold mb-1">{t("Good for")}</legend>
            <div className="survey-chips wrap">
              {mealOptions.map((m) => (
                <button
                  type="button"
                  key={m}
                  className={f.meals.includes(m) ? "selected" : ""}
                  onClick={() => set("meals", toggle(f.meals, m))}
                >
                  {t(m)}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className="grid gap-2">
            <legend className="text-sm font-semibold mb-1">{t("Contains (allergens)")}</legend>
            <div className="survey-chips wrap">
              {commonAllergens.map((a) => (
                <button
                  type="button"
                  key={a}
                  className={f.allergens.includes(a) ? "selected" : ""}
                  onClick={() => set("allergens", toggle(f.allergens, a))}
                >
                  {t(a)}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="grid grid-cols-2 gap-3">
            <label>
              {t("Type")}
              <select
                className="field"
                value={f.animal}
                onChange={(e) => set("animal", e.target.value as Animal)}
              >
                <option value="meat">{t("Has meat")}</option>
                <option value="fish">{t("Fish or seafood")}</option>
                <option value="veg">{t("Vegetarian")}</option>
                <option value="vegan">{t("Vegan")}</option>
              </select>
            </label>
            <label>
              {t("Cost")}
              <select
                className="field"
                value={f.cost}
                onChange={(e) => set("cost", Number(e.target.value) as 1 | 2 | 3)}
              >
                <option value={1}>{t("Budget")}</option>
                <option value={2}>{t("Moderate")}</option>
                <option value={3}>{t("Premium")}</option>
              </select>
            </label>
          </div>
          <Button>{t("Save recipe")}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export const recipeFilters = [
  "All",
  ...sections,
  "High protein",
  "Budget",
  "Vegan",
  "My recipes",
] as const;
export type RecipeFilter = (typeof recipeFilters)[number];
export function matchesFilter(r: Recipe, f: RecipeFilter) {
  switch (f) {
    case "All":
      return true;
    case "High protein":
      return r.protein / r.calories >= 0.075;
    case "Budget":
      return r.cost === 1;
    case "Vegan":
      return r.animal === "vegan";
    case "My recipes":
      return !!r.custom;
    default:
      return (r.section ?? sectionOf(r)) === f;
  }
}
