import { createFileRoute } from "@tanstack/react-router";
import { Workspace } from "@/components/mealflow-workspace";

export const Route = createFileRoute("/meal-prep")({
  head: () => ({
    meta: [
      { title: "Meal Prep — MealFlow" },
      { name: "description", content: "Prep ahead with cooking timers and leftovers." },
      { property: "og:title", content: "Meal Prep — MealFlow" },
      { property: "og:description", content: "Prep ahead with cooking timers and leftovers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <Workspace section="Meal Prep" />,
});
