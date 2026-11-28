import { createFileRoute } from "@tanstack/react-router";
import { Workspace } from "@/components/mealflow-workspace";

export const Route = createFileRoute("/tracker")({
  head: () => ({
    meta: [
      { title: "Macro Tracker — MealFlow" },
      { name: "description", content: "Track calories, protein, carbs and fat for every meal." },
      { property: "og:title", content: "Macro Tracker — MealFlow" },
      { property: "og:description", content: "Track calories, protein, carbs and fat for every meal." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <Workspace section="Tracker" />,
});
