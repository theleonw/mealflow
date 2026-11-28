import { Bookmark, Clock, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMealFlow } from "./mealflow-provider";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { Recipe } from "@/lib/mealflow";
import { t } from "@/lib/i18n";
export function RecipeCard({ recipe, onOpen }: { recipe: Recipe; onOpen: (r: Recipe) => void }) {
  const { saved, requireUser, refresh } = useMealFlow();
  const isSaved = saved.some((r) => r.recipe_key === recipe.id);
  async function save() {
    const u = requireUser();
    if (!u) return;
    const { error } = isSaved
      ? await supabase
          .from("saved_recipes")
          .delete()
          .eq("user_id", u.id)
          .eq("recipe_key", recipe.id)
      : await supabase.from("saved_recipes").insert({ user_id: u.id, recipe_key: recipe.id });
    if (error) toast.error(t("Could not update your collection."));
    else {
      await refresh();
      toast.success(isSaved ? t("Recipe removed") : t("Recipe saved"));
    }
  }
  return (
    <article className="recipe-card">
      <img
        src={recipe.image}
        alt={t(recipe.title)}
        width={1024}
        height={768}
        loading="lazy"
        onError={(e) => {
          if (recipe.fallback && e.currentTarget.src !== recipe.fallback)
            e.currentTarget.src = recipe.fallback;
        }}
        className="recipe-image"
      />
      {!recipe.custom && (
        <Button
          size="icon"
          variant="ghost"
          className="save-recipe"
          aria-label={t(isSaved ? "Unsave {name}" : "Save {name}", { name: t(recipe.title) })}
          onClick={() => void save()}
        >
          <Bookmark className={isSaved ? "fill-primary text-primary" : ""} />
        </Button>
      )}
      <div className="recipe-body">
        <span className="recipe-tag">{t(recipe.tag)}</span>
        <h3>
          <Button
            variant="link"
            className="h-auto p-0 text-foreground whitespace-normal text-left justify-start"
            onClick={() => onOpen(recipe)}
          >
            {t(recipe.title)}
          </Button>
        </h3>
        <div className="flex items-center justify-between subtle text-xs">
          <span className="flex items-center gap-1">
            <Clock size={12} />
            {recipe.time} {t("min")}
          </span>
          <span className="flex items-center gap-1">
            <Flame size={12} />
            {recipe.calories} {t("kcal")}
          </span>
        </div>
      </div>
    </article>
  );
}
