import { allergenCodes, ingredients } from "./ingredients";
import breakfast from "./breakfast";
import lunch from "./lunch";
import dinner from "./dinner";
import saladsSoups from "./salads-soups";
import smoothies from "./smoothies";
import snacksDesserts from "./snacks-desserts";
import extras from "./extras";

export type Section =
  "Breakfast" | "Lunch" | "Dinner" | "Salads" | "Soups" | "Smoothies" | "Snacks" | "Desserts";

/** Menu sections, in the order Discover shows them. */
export const sections: Section[] = [
  "Breakfast",
  "Lunch",
  "Dinner",
  "Salads",
  "Soups",
  "Smoothies",
  "Snacks",
  "Desserts",
];

type Meal = "Breakfast" | "Lunch" | "Dinner" | "Snack" | "Dessert";
const codes: Record<string, { section: Section; meals: Meal[] }> = {
  B: { section: "Breakfast", meals: ["Breakfast"] },
  L: { section: "Lunch", meals: ["Lunch", "Dinner"] },
  D: { section: "Dinner", meals: ["Dinner", "Lunch"] },
  S: { section: "Salads", meals: ["Lunch", "Dinner"] },
  O: { section: "Soups", meals: ["Lunch", "Dinner"] },
  M: { section: "Smoothies", meals: ["Breakfast", "Snack"] },
  N: { section: "Snacks", meals: ["Snack"] },
  P: { section: "Desserts", meals: ["Dessert"] },
};

export type LibraryRecipe = {
  id: string;
  title: string;
  tag: string;
  time: number;
  protein: number;
  carbs: number;
  fat: number;
  ingredients: string[];
  amounts: number[];
  allergens: string[];
  steps: string[];
  meals: Meal[];
  animal: "meat" | "fish" | "veg" | "vegan";
  cost: 1 | 2 | 3;
  section: Section;
  query: string;
};

/** Spanish for every library text, merged into the app dictionary. */
export const libraryEs: Record<string, string> = {
  Quick: "Rápida",
  "Plant-based": "Vegetal",
  "Light & fresh": "Ligera y fresca",
  Comforting: "Reconfortante",
  "Sweet treat": "Antojo dulce",
  "Pre or post workout": "Pre o post entreno",
  Breakfast: "Desayuno",
  Lunch: "Almuerzo",
  Dinner: "Cena",
  Salads: "Ensaladas",
  Soups: "Sopas",
  Smoothies: "Batidos",
  Snacks: "Snacks",
  Desserts: "Postres",
};

const rank = { M: 3, F: 2, V: 1, "": 0 } as const;
const animals = ["vegan", "veg", "fish", "meat"] as const;

function tagFor(r: Omit<LibraryRecipe, "tag">, kcal: number) {
  if (r.protein >= 25 || (kcal > 0 && (r.protein * 4) / kcal >= 0.3)) return "High protein";
  if (r.section === "Smoothies") return "Pre or post workout";
  if (r.section === "Desserts") return "Sweet treat";
  if (r.animal === "vegan") return "Plant-based";
  if (r.time <= 10) return "Quick";
  if (r.section === "Soups") return "Comforting";
  if (r.section === "Salads") return "Light & fresh";
  return "Budget friendly";
}

function parse(block: string): LibraryRecipe[] {
  return block
    .trim()
    .split("\n")
    .filter((l) => l && !l.startsWith("//"))
    .map((line) => {
      const [
        id = "",
        code = "",
        time = "",
        cost = "",
        en = "",
        es = "",
        items = "",
        stepsEn = "",
        stepsEs = "",
        query = "",
      ] = line.split("|");
      const kind = codes[code];
      if (!kind || !query) throw new Error(`Bad recipe line: ${id}`);
      const parts = items.split(" ").map((x) => {
        const [key = "", grams = ""] = x.split(":");
        const ing = ingredients[key];
        if (!ing) throw new Error(`Unknown ingredient "${key}" in ${id}`);
        return { ing, grams: Number(grams) };
      });
      const sum = (k: "p" | "c" | "f") =>
        Math.round(parts.reduce((n, { ing, grams }) => n + (ing[k] * grams) / 100, 0));
      const allergens = [
        ...new Set(parts.flatMap(({ ing }) => [...ing.a].flatMap((c) => allergenCodes[c] ?? []))),
      ];
      const animal = animals[Math.max(...parts.map(({ ing }) => rank[ing.k]))] ?? "vegan";
      const steps = stepsEn.split(" / ");
      const pasos = stepsEs.split(" / ");
      if (steps.length !== pasos.length) throw new Error(`Steps do not match in ${id}`);
      libraryEs[en] = es;
      steps.forEach((s, i) => (libraryEs[s] = pasos[i] ?? s));
      parts.forEach(({ ing }) => (libraryEs[ing.en] = ing.es));
      const base = {
        id,
        title: en,
        time: Number(time),
        protein: sum("p"),
        carbs: sum("c"),
        fat: sum("f"),
        ingredients: parts.map(({ ing }) => ing.en),
        amounts: parts.map(({ grams }) => grams),
        allergens,
        steps,
        meals: kind.meals,
        animal,
        cost: Number(cost) as 1 | 2 | 3,
        section: kind.section,
        query,
      };
      const kcal = base.protein * 4 + base.carbs * 4 + base.fat * 9;
      return { ...base, tag: tagFor(base, kcal) };
    });
}

export const library: LibraryRecipe[] = [
  breakfast,
  lunch,
  dinner,
  saladsSoups,
  smoothies,
  snacksDesserts,
  extras,
].flatMap(parse);
