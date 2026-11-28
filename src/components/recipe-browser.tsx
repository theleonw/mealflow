import { useMemo, useState } from "react";
import { ArrowRight, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RecipeCard } from "./recipe-card";
import { matchesFilter, recipeFilters, type RecipeFilter } from "./food-features";
import { sections, type Section } from "@/lib/library";
import { sectionOf, type Recipe } from "@/lib/recipes";
import { t } from "@/lib/i18n";

const PAGE = 24;
const sectionEmoji: Record<Section, string> = {
  Breakfast: "🍳",
  Lunch: "🥗",
  Dinner: "🍽️",
  Salads: "🥬",
  Soups: "🍲",
  Smoothies: "🥤",
  Snacks: "🥜",
  Desserts: "🍰",
};

/** Discover: all recipes by section, with search and filters. */
export function RecipeBrowser({
  recipes,
  onOpen,
  onCreate,
}: {
  recipes: Recipe[];
  onOpen: (r: Recipe) => void;
  onCreate: () => void;
}) {
  const [filter, setFilter] = useState<RecipeFilter>("All");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const q = query.trim().toLowerCase();

  const matches = useMemo(
    () =>
      recipes.filter(
        (r) =>
          matchesFilter(r, filter) &&
          (!q ||
            `${r.title} ${t(r.title)} ${r.ingredients.join(" ")} ${r.ingredients.map((i) => t(i)).join(" ")}`
              .toLowerCase()
              .includes(q)),
      ),
    [recipes, filter, q],
  );
  const bySection = useMemo(() => {
    const map = new Map<Section, Recipe[]>();
    for (const r of recipes) {
      if (r.custom) continue;
      const s = r.section ?? sectionOf(r);
      map.set(s, [...(map.get(s) ?? []), r]);
    }
    return map;
  }, [recipes]);

  function choose(f: RecipeFilter) {
    setFilter(f);
    setLimit(PAGE);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const grouped = filter === "All" && !q;
  return (
    <>
      <div className="flex gap-3 mb-4">
        <label className="search-field max-w-md flex-1 min-w-0">
          <Search size={16} />
          <input
            placeholder={t("Search {n} recipes…", { n: recipes.length })}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(PAGE);
            }}
            aria-label={t("Search recipes")}
          />
        </label>
        <Button onClick={onCreate} className="shrink-0">
          <Plus />
          {t("Create")}
        </Button>
      </div>
      <div className="filter-chips mb-6">
        {recipeFilters.map((f) => (
          <button
            key={f}
            type="button"
            className={filter === f ? "selected" : ""}
            onClick={() => choose(f)}
          >
            {f in sectionEmoji ? `${sectionEmoji[f as Section]} ` : ""}
            {t(f)}
          </button>
        ))}
      </div>

      {grouped ? (
        sections.map((s) => {
          const list = bySection.get(s) ?? [];
          if (!list.length) return null;
          return (
            <section key={s} className="recipe-shelf">
              <div className="flex items-end justify-between gap-3 mb-3">
                <h2 className="section-title">
                  {sectionEmoji[s]} {t(s)}
                  <span className="subtle text-sm font-normal ml-2">{list.length}</span>
                </h2>
                <Button variant="link" className="text-xs h-auto p-0" onClick={() => choose(s)}>
                  {t("See all")} <ArrowRight />
                </Button>
              </div>
              <div className="shelf-row">
                {list.slice(0, 10).map((r) => (
                  <RecipeCard key={r.id} recipe={r} onOpen={onOpen} />
                ))}
              </div>
            </section>
          );
        })
      ) : (
        <>
          <p className="subtle text-sm mb-4">{t("{n} recipes", { n: matches.length })}</p>
          <div className="recipe-grid">
            {matches.slice(0, limit).map((r) => (
              <RecipeCard key={r.id} recipe={r} onOpen={onOpen} />
            ))}
          </div>
          {matches.length > limit && (
            <div className="flex justify-center mt-6">
              <Button variant="outline" onClick={() => setLimit((n) => n + PAGE)}>
                {t("Show more recipes ({n} left)", { n: matches.length - limit })}
              </Button>
            </div>
          )}
          {!matches.length && (
            <div className="empty-state">
              <h3 className="font-semibold">{t("No recipes match")}</h3>
              <p className="subtle mt-1">{t("Try another word or filter.")}</p>
            </div>
          )}
        </>
      )}
    </>
  );
}
