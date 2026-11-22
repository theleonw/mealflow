import { createFileRoute } from "@tanstack/react-router";
import { Workspace } from "@/components/mealflow-workspace";

export const Route = createFileRoute("/grocery-list")({
  head: () => ({
    meta: [
      { title: "Grocery List — MealFlow" },
      { name: "description", content: "Build grocery lists from your meal plan." },
      { property: "og:title", content: "Grocery List — MealFlow" },
      { property: "og:description", content: "Build grocery lists from your meal plan." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <Workspace section="Grocery List" />,
});
