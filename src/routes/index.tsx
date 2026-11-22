import { createFileRoute } from "@tanstack/react-router";
import { Workspace } from "@/components/mealflow-workspace";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Home — MealFlow" },
      { name: "description", content: "Plan meals, track your pantry, groceries, budget and nutrition in one app." },
      { property: "og:title", content: "Home — MealFlow" },
      { property: "og:description", content: "Plan meals, track your pantry, groceries, budget and nutrition in one app." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <Workspace section="Home" />,
});
