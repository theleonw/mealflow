import { createFileRoute } from "@tanstack/react-router";
import { Workspace } from "@/components/mealflow-workspace";

export const Route = createFileRoute("/meal-planner")({
  head: () => ({
    meta: [
      { title: "Meal Planner — MealFlow" },
      { name: "description", content: "Plan your weekly meals safely around your allergies." },
      { property: "og:title", content: "Meal Planner — MealFlow" },
      { property: "og:description", content: "Plan your weekly meals safely around your allergies." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <Workspace section="Meal Planner" />,
});
